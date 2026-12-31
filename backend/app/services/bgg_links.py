import math
from collections.abc import Sequence
from datetime import timedelta

from sqlalchemy.orm import Session

from app.core.clock import get_current_time
from app.core.enums import BggLinkStatus, GameNameKind, GameNameSource, RateLimitedAction
from app.core.errors import (
    ConflictError,
    ExternalServiceError,
    ForbiddenError,
    NotFoundError,
)
from app.crud.bgg_links import (
    add_pending_link,
    delete_bgg_names,
    delete_link_candidates,
    delete_pending_link,
    delete_unused_candidates,
    find_hand_written_details,
    find_pending_link,
    list_candidate_rows,
    list_names,
    list_unaccepted_link_rows,
    map_game_ids_by_bgg_id,
    replace_mechanics,
    reserve_bgg_id,
    save_candidates,
)
from app.crud.games import (
    add_expansion_links,
    add_games,
    find_primary_name,
    list_game_rows_by_id,
    list_unlinked_game_ids,
)
from app.integrations.bgg.client import BggClient, BggUnavailableError
from app.integrations.bgg.parser import BggGame, BggSearchResult
from app.models.bgg_link import BggCandidate, HandWrittenDetails
from app.models.game import Game, GameName
from app.models.user import User
from app.schemas.bgg import (
    BggAddition,
    BggCandidateSummary,
    BggConfirmations,
    BggLinkedGame,
    BggQuestion,
    BggSearchItem,
    BggSearchPage,
    NewBggGameForm,
)
from app.schemas.game import GameDetails
from app.schemas.match import NamedItem
from app.services.bgg_matching import normalize_name
from app.services.game_lists import put_game_in_list
from app.services.game_merging import merge_games
from app.services.game_names import find_similar_game_ids
from app.services.games import get_existing_game, get_game_details, list_summaries_by_id
from app.services.rate_limits import ensure_attempt_is_allowed, record_attempt

# Fills whole rows of two or four cards. BGG gives the covers of up to 20 games per request.
BGG_GAMES_PER_PAGE = 8
BGG_UNAVAILABLE_MESSAGE = (
    "Por ahora no podemos consultar BoardGameGeek. Puedes añadir el juego a mano."
)
# What a person can write by hand and BGG replaces.
REPLACED_FIELDS = (
    "year_published",
    "minimum_players",
    "maximum_players",
    "minimum_playing_minutes",
    "maximum_playing_minutes",
)
BGG_ONLY_FIELDS = (
    "bgg_id",
    "description",
    "minimum_age",
    "complexity_weight",
    "bgg_average_rating",
    "cover_image_url",
    "thumbnail_url",
    "bgg_synced_at",
)


def ask_bgg_for(database_session: Session, user: User, client: BggClient | None) -> BggClient:
    """Checks that BGG can be used, and that one person does not use all of its requests."""
    if client is None:
        raise ExternalServiceError(BGG_UNAVAILABLE_MESSAGE)
    origin = f"user:{user.id}"
    ensure_attempt_is_allowed(database_session, RateLimitedAction.BGG_REQUEST, origin)
    record_attempt(database_session, RateLimitedAction.BGG_REQUEST, origin)
    return client


def find_thumbnail_urls(client: BggClient, bgg_ids: Sequence[int]) -> dict[int, str | None]:
    """The search of BGG has no covers. Without them it is still useful, so nothing fails."""
    try:
        games = client.get_games(bgg_ids)
    except BggUnavailableError:
        return {}
    return {game.bgg_id: game.thumbnail_url for game in games}


def search_bgg(
    database_session: Session, user: User, client: BggClient | None, name: str, page_number: int
) -> BggSearchPage:
    """Games with exactly that name come first, because BGG answers in alphabetical order.

    BGG has no pages, so each one searches again. It only asks for the covers of that page.
    """
    available_client = ask_bgg_for(database_session, user, client)
    try:
        results = available_client.search(name)
    except BggUnavailableError as error:
        raise ExternalServiceError(BGG_UNAVAILABLE_MESSAGE) from error
    searched_name = normalize_name(name)

    def get_relevance(result: BggSearchResult) -> tuple[bool, bool, int]:
        result_name = normalize_name(result.name)
        return (
            result_name != searched_name,
            not result_name.startswith(searched_name),
            len(result_name),
        )

    first_position = (page_number - 1) * BGG_GAMES_PER_PAGE
    page_results = sorted(results, key=get_relevance)[
        first_position : first_position + BGG_GAMES_PER_PAGE
    ]
    bgg_ids = [result.bgg_id for result in page_results]
    thumbnail_urls = find_thumbnail_urls(available_client, bgg_ids)
    known_games = map_game_ids_by_bgg_id(database_session, bgg_ids)
    games = [
        BggSearchItem(
            bgg_id=result.bgg_id,
            name=result.name,
            year_published=result.year_published,
            is_expansion=result.is_expansion,
            thumbnail_url=thumbnail_urls.get(result.bgg_id),
            game_id=known_games.get(result.bgg_id),
        )
        for result in page_results
    ]
    return BggSearchPage(games=games, page_count=math.ceil(len(results) / BGG_GAMES_PER_PAGE))


def fetch_bgg_game(client: BggClient, bgg_id: int) -> BggGame:
    try:
        games = client.get_games([bgg_id])
    except BggUnavailableError as error:
        raise ExternalServiceError(BGG_UNAVAILABLE_MESSAGE) from error
    if not games:
        raise NotFoundError("No encontramos este juego en BoardGameGeek.")
    return games[0]


def write_bgg_names(
    database_session: Session, game_id: int, primary_name: str, bgg_game: BggGame
) -> None:
    """Every other name is saved to find the game with it, without repeating the same one."""
    names = {normalize_name(primary_name): primary_name}
    for name in (bgg_game.name, *bgg_game.alternative_names):
        names.setdefault(normalize_name(name), name)
    known_names = {normalize_name(saved.name) for saved in list_names(database_session, game_id)}
    database_session.add_all(
        [
            GameName(
                game_id=game_id,
                name=name,
                kind=GameNameKind.PRIMARY if name == primary_name else GameNameKind.ALTERNATIVE,
                source=GameNameSource.BGG,
            )
            for normalized_name, name in names.items()
            if name == primary_name or normalized_name not in known_names
        ]
    )
    database_session.flush()


def write_bgg_data(database_session: Session, game: Game, bgg_game: BggGame) -> None:
    game.bgg_id = bgg_game.bgg_id
    game.description = bgg_game.description
    game.minimum_age = bgg_game.minimum_age
    game.complexity_weight = bgg_game.complexity_weight
    game.bgg_average_rating = bgg_game.average_rating
    game.cover_image_url = bgg_game.cover_image_url
    game.thumbnail_url = bgg_game.thumbnail_url
    game.bgg_synced_at = get_current_time()
    game.year_published = bgg_game.year_published
    game.minimum_players = bgg_game.minimum_players
    game.maximum_players = bgg_game.maximum_players
    game.minimum_playing_minutes = bgg_game.minimum_playing_minutes
    game.maximum_playing_minutes = bgg_game.maximum_playing_minutes
    database_session.flush()
    replace_mechanics(database_session, game.id, bgg_game.mechanics)
    related_games = map_game_ids_by_bgg_id(
        database_session, [*bgg_game.base_game_bgg_ids, *bgg_game.expansion_bgg_ids]
    )
    add_expansion_links(
        database_session,
        [
            (related_games[bgg_id], game.id)
            for bgg_id in bgg_game.base_game_bgg_ids
            if bgg_id in related_games
        ]
        + [
            (game.id, related_games[bgg_id])
            for bgg_id in bgg_game.expansion_bgg_ids
            if bgg_id in related_games
        ],
    )


def link_game(
    database_session: Session, game: Game, bgg_game: BggGame, *, is_accepted: bool
) -> int:
    """Completes a game added by hand, which keeps its lists, reviews and matches.

    If BGG's game was already in the catalog, both become one. Returns the id that stays.
    """
    reserve_bgg_id(database_session, bgg_game.bgg_id)
    known_game_id = map_game_ids_by_bgg_id(database_session, [bgg_game.bgg_id]).get(bgg_game.bgg_id)
    if known_game_id is not None:
        merge_games(database_session, game.id, known_game_id)
        return known_game_id
    written_name = find_primary_name(database_session, game.id)
    # A translated title is as correct as the original one, so it stays with BGG's spelling.
    primary_name = next(
        (
            name
            for name in (bgg_game.name, *bgg_game.alternative_names)
            if normalize_name(name) == normalize_name(written_name.name)
        ),
        bgg_game.name,
    )
    database_session.add(
        HandWrittenDetails(
            game_id=game.id,
            name_id=written_name.id,
            is_link_accepted=is_accepted,
            **{field: getattr(game, field) for field in REPLACED_FIELDS},
        )
    )
    written_name.kind = GameNameKind.MISSPELLING
    database_session.flush()
    write_bgg_names(database_session, game.id, primary_name, bgg_game)
    write_bgg_data(database_session, game, bgg_game)
    delete_pending_link(database_session, game.id)
    delete_unused_candidates(database_session)
    return game.id


def create_game_from_bgg(database_session: Session, bgg_game: BggGame) -> int:
    game = Game(default_match_mode=bgg_game.match_mode)
    add_games(database_session, [game])
    write_bgg_names(database_session, game.id, bgg_game.name, bgg_game)
    write_bgg_data(database_session, game, bgg_game)
    return game.id


def find_possible_copies(
    database_session: Session, bgg_game: BggGame, searched_name: str
) -> list[int]:
    """Games added by hand that could be this one. Those with the same name come first."""
    known_names = {normalize_name(name) for name in (bgg_game.name, *bgg_game.alternative_names)}
    # Any other text would let people link a game to something unrelated.
    name = searched_name if normalize_name(searched_name) in known_names else bgg_game.name
    return list_unlinked_game_ids(
        database_session, find_similar_game_ids(database_session, name), name
    )


def add_bgg_game(
    database_session: Session, user: User, client: BggClient | None, form: NewBggGameForm
) -> BggAddition:
    game_id = map_game_ids_by_bgg_id(database_session, [form.bgg_id]).get(form.bgg_id)
    if game_id is None:
        available_client = ask_bgg_for(database_session, user, client)
        bgg_game = fetch_bgg_game(available_client, form.bgg_id)
        possible_copies = find_possible_copies(database_session, bgg_game, form.searched_name)
        if form.same_game_id is not None:
            if form.same_game_id not in possible_copies:
                raise ConflictError("Ese juego ya no se puede unir con este.")
            game = get_existing_game(database_session, form.same_game_id)
            game_id = link_game(
                database_session, game, bgg_game, is_accepted=game.created_by_user_id == user.id
            )
        elif possible_copies and not form.is_different_confirmed:
            return BggAddition(
                game=None,
                similar_games=list_summaries_by_id(database_session, user, possible_copies),
            )
        else:
            reserve_bgg_id(database_session, form.bgg_id)
            # Someone else could have added it while BGG was answering.
            game_id = map_game_ids_by_bgg_id(database_session, [form.bgg_id]).get(
                form.bgg_id
            ) or create_game_from_bgg(database_session, bgg_game)
    if form.game_list is not None:
        put_game_in_list(database_session, form.game_list, user.id, game_id)
    database_session.commit()
    return BggAddition(game=get_game_details(database_session, user, game_id), similar_games=[])


def get_own_game(database_session: Session, user: User, game_id: int) -> Game:
    game = get_existing_game(database_session, game_id)
    if game.created_by_user_id != user.id:
        raise ForbiddenError("Solo quien añadió este juego puede hacerlo.")
    return game


def confirm_link(
    database_session: Session, user: User, client: BggClient | None, game_id: int, bgg_id: int
) -> GameDetails:
    game = get_own_game(database_session, user, game_id)
    if game.bgg_id is not None:
        raise ConflictError("Este juego ya tiene los datos de BoardGameGeek.")
    bgg_game = fetch_bgg_game(ask_bgg_for(database_session, user, client), bgg_id)
    final_game_id = link_game(database_session, game, bgg_game, is_accepted=True)
    database_session.commit()
    return get_game_details(database_session, user, final_game_id)


def undo_link(database_session: Session, user: User, game_id: int) -> GameDetails:
    """The game goes back to what the person wrote, and it is never linked automatically again."""
    game = get_own_game(database_session, user, game_id)
    written_details = find_hand_written_details(database_session, game_id)
    if written_details is None:
        raise ConflictError("Este juego no se puede separar de BoardGameGeek.")
    delete_bgg_names(database_session, game_id)
    written_name = database_session.get_one(GameName, written_details.name_id)
    written_name.kind = GameNameKind.PRIMARY
    for field in REPLACED_FIELDS:
        setattr(game, field, getattr(written_details, field))
    for field in BGG_ONLY_FIELDS:
        setattr(game, field, None)
    replace_mechanics(database_session, game_id, [])
    database_session.delete(written_details)
    add_pending_link(database_session, game_id, BggLinkStatus.DISMISSED)
    database_session.commit()
    return get_game_details(database_session, user, game_id)


def accept_link(database_session: Session, user: User, game_id: int) -> None:
    get_own_game(database_session, user, game_id)
    written_details = find_hand_written_details(database_session, game_id)
    if written_details is not None:
        written_details.is_link_accepted = True
    database_session.commit()


def dismiss_candidates(database_session: Session, user: User, game_id: int) -> None:
    """None of them is the game, so nobody asks again."""
    get_own_game(database_session, user, game_id)
    if find_pending_link(database_session, game_id) is not None:
        add_pending_link(database_session, game_id, BggLinkStatus.DISMISSED)
        delete_link_candidates(database_session, game_id)
        delete_unused_candidates(database_session)
    database_session.commit()


def list_confirmations(database_session: Session, user: User) -> BggConfirmations:
    candidates_by_game: dict[int, list[BggCandidateSummary]] = {}
    for row in list_candidate_rows(database_session, user.id):
        candidates_by_game.setdefault(row.game_id, []).append(
            BggCandidateSummary(
                bgg_id=row.bgg_id,
                name=row.name,
                year_published=row.year_published,
                thumbnail_url=row.thumbnail_url,
            )
        )
    names = {
        row.game.id: row.name
        for row in list_game_rows_by_id(database_session, user.id, list(candidates_by_game))
    }
    return BggConfirmations(
        questions=[
            BggQuestion(game=NamedItem(id=game_id, name=names[game_id]), candidates=candidates)
            for game_id, candidates in candidates_by_game.items()
        ],
        linked_games=[
            BggLinkedGame(
                game=NamedItem(id=row.game_id, name=row.name),
                year_published=row.year_published,
                thumbnail_url=row.thumbnail_url,
            )
            for row in list_unaccepted_link_rows(database_session, user.id)
        ],
    )


def ask_creator(database_session: Session, game_id: int, candidates: Sequence[BggGame]) -> None:
    delete_link_candidates(database_session, game_id)
    add_pending_link(database_session, game_id, BggLinkStatus.NEEDS_CONFIRMATION)
    save_candidates(
        database_session,
        game_id,
        [
            BggCandidate(
                bgg_id=candidate.bgg_id,
                name=candidate.name,
                year_published=candidate.year_published,
                thumbnail_url=candidate.thumbnail_url,
            )
            for candidate in candidates
        ],
    )


# How long to wait after each attempt without results. After the last one, it is not tried again.
RETRY_DELAYS = (timedelta(days=7), timedelta(days=30), timedelta(days=30))
