from sqlalchemy.orm import Session

from app.core.enums import GameList, GameNameKind
from app.core.errors import (
    ConflictError,
    ForbiddenError,
    InvalidFieldError,
    NotFoundError,
    NotLoggedInError,
)
from app.crud.bgg_links import (
    add_pending_link,
    find_hand_written_details,
    list_mechanic_names,
)
from app.crud.games import (
    GameRow,
    add_game_name,
    add_games,
    find_game,
    find_game_id_by_identical_name,
    find_primary_name,
    list_base_game_ids,
    list_expansion_ids,
    list_game_rows,
    list_game_rows_by_id,
    replace_base_game,
    reserve_game_name,
)
from app.models.game import Game, GameName
from app.models.user import User
from app.schemas.game import (
    ConfirmedNameForm,
    GameDetails,
    GameForm,
    GameNameMatches,
    GamePage,
    GameSummary,
    NewGameForm,
)
from app.services.game_lists import put_game_in_list
from app.services.game_names import find_similar_game_ids

GAMES_PER_PAGE = 48
GAME_NOT_FOUND_MESSAGE = "No encontramos este juego."
SIMILAR_GAMES_MESSAGE = "Hay juegos con un nombre parecido. Revisa si es alguno de ellos."
NAME_IN_USE_MESSAGE = "Ya existe un juego con ese nombre."
BASE_GAME_NOT_FOUND_MESSAGE = "Elige un juego de la lista."
OWN_EXPANSION_MESSAGE = "Un juego no puede ser expansión de sí mismo."


def build_game_summary(row: GameRow) -> GameSummary:
    game = row.game
    return GameSummary(
        id=game.id,
        name=row.name,
        year_published=game.year_published,
        minimum_players=game.minimum_players,
        maximum_players=game.maximum_players,
        minimum_playing_minutes=game.minimum_playing_minutes,
        maximum_playing_minutes=game.maximum_playing_minutes,
        default_match_mode=game.default_match_mode,
        thumbnail_url=game.thumbnail_url,
        is_expansion=row.is_expansion,
        is_in_collection=row.is_in_collection,
        is_favorite=row.is_favorite,
        is_in_wishlist=row.is_in_wishlist,
    )


def list_games(
    database_session: Session,
    user: User | None,
    search: str | None,
    game_list: GameList | None,
    page_number: int,
) -> GamePage:
    if game_list is not None and user is None:
        raise NotLoggedInError
    rows = list_game_rows(
        database_session,
        user_id=user.id if user else None,
        search=search.strip() if search else None,
        game_list=game_list,
        list_owner_ids=[user.id] if user else [],
        limit=GAMES_PER_PAGE + 1,
        offset=(page_number - 1) * GAMES_PER_PAGE,
    )
    return GamePage(
        games=[build_game_summary(row) for row in rows[:GAMES_PER_PAGE]],
        has_more=len(rows) > GAMES_PER_PAGE,
    )


def list_summaries_by_id(
    database_session: Session, user: User | None, game_ids: list[int]
) -> list[GameSummary]:
    """Keeps the order of the ids."""
    rows = list_game_rows_by_id(database_session, user.id if user else None, game_ids)
    summaries = {row.game.id: build_game_summary(row) for row in rows}
    return [summaries[game_id] for game_id in game_ids if game_id in summaries]


def get_game_details(database_session: Session, user: User | None, game_id: int) -> GameDetails:
    user_id = user.id if user else None
    rows = list_game_rows_by_id(database_session, user_id, [game_id])
    if not rows:
        raise NotFoundError(GAME_NOT_FOUND_MESSAGE)
    [row] = rows
    base_games = list_game_rows_by_id(
        database_session, user_id, list_base_game_ids(database_session, game_id)
    )
    expansions = list_game_rows_by_id(
        database_session, user_id, list_expansion_ids(database_session, game_id)
    )
    is_creator = user_id is not None and row.game.created_by_user_id == user_id
    is_linked = row.game.bgg_id is not None
    return GameDetails(
        **build_game_summary(row).model_dump(),
        base_games=[build_game_summary(base_game) for base_game in base_games],
        expansions=[build_game_summary(expansion) for expansion in expansions],
        can_edit=is_creator and not is_linked,
        can_link=is_creator and not is_linked,
        can_undo_link=is_creator
        and is_linked
        and find_hand_written_details(database_session, game_id) is not None,
        bgg_id=row.game.bgg_id,
        description=row.game.description,
        minimum_age=row.game.minimum_age,
        complexity_weight=row.game.complexity_weight,
        bgg_average_rating=row.game.bgg_average_rating,
        cover_image_url=row.game.cover_image_url,
        mechanics=list(list_mechanic_names(database_session, game_id)) if is_linked else [],
    )


def find_name_matches(database_session: Session, user: User, name: str) -> GameNameMatches:
    identical_game_id = find_game_id_by_identical_name(database_session, name)
    identical = (
        list_summaries_by_id(database_session, user, [identical_game_id])
        if identical_game_id is not None
        else []
    )
    similar_game_ids = find_similar_game_ids(database_session, name)
    return GameNameMatches(
        identical=identical[0] if identical else None,
        similar=list_summaries_by_id(database_session, user, similar_game_ids),
    )


def check_base_game(
    database_session: Session, base_game_id: int | None, expansion_game_id: int | None = None
) -> None:
    if base_game_id is None:
        return
    if base_game_id == expansion_game_id:
        raise InvalidFieldError("base_game_id", OWN_EXPANSION_MESSAGE)
    if find_game(database_session, base_game_id) is None:
        raise InvalidFieldError("base_game_id", BASE_GAME_NOT_FOUND_MESSAGE)


def add_game(database_session: Session, user: User, form: NewGameForm) -> tuple[GameDetails, bool]:
    """Reuses the game if its name already exists. The second value tells whether it is new."""
    reserve_game_name(database_session, form.name)
    game_id = find_game_id_by_identical_name(database_session, form.name)
    is_new = game_id is None
    if game_id is None:
        has_similar_games = bool(find_similar_game_ids(database_session, form.name))
        if has_similar_games and not form.is_different_confirmed:
            raise ConflictError(SIMILAR_GAMES_MESSAGE)
        check_base_game(database_session, form.base_game_id)
        game = Game(
            **form.model_dump(
                exclude={"name", "base_game_id", "is_different_confirmed", "game_list"}
            ),
            created_by_user_id=user.id,
            names=[GameName(name=form.name, kind=GameNameKind.PRIMARY)],
        )
        add_games(database_session, [game])
        replace_base_game(database_session, game.id, form.base_game_id)
        add_pending_link(database_session, game.id)
        game_id = game.id
    if form.game_list is not None:
        put_game_in_list(database_session, form.game_list, user.id, game_id)
    database_session.commit()
    return get_game_details(database_session, user, game_id), is_new


def get_existing_game(database_session: Session, game_id: int) -> Game:
    game = find_game(database_session, game_id)
    if game is None:
        raise NotFoundError(GAME_NOT_FOUND_MESSAGE)
    return game


def update_game(database_session: Session, user: User, game_id: int, form: GameForm) -> GameDetails:
    game = get_existing_game(database_session, game_id)
    if game.created_by_user_id != user.id:
        raise ForbiddenError("Solo quien añadió este juego puede editarlo.")
    if game.bgg_id is not None:
        raise ConflictError("Los datos de este juego vienen de BoardGameGeek.")
    reserve_game_name(database_session, form.name)
    if find_game_id_by_identical_name(database_session, form.name) not in (None, game.id):
        raise InvalidFieldError("name", NAME_IN_USE_MESSAGE)
    check_base_game(database_session, form.base_game_id, game.id)
    find_primary_name(database_session, game.id).name = form.name
    for field, value in form.model_dump(exclude={"name", "base_game_id"}).items():
        setattr(game, field, value)
    replace_base_game(database_session, game.id, form.base_game_id)
    database_session.commit()
    return get_game_details(database_session, user, game.id)


def confirm_game_name(
    database_session: Session, user: User, game_id: int, form: ConfirmedNameForm
) -> GameDetails:
    """Someone wrote the game in another way and said it is this one."""
    game = get_existing_game(database_session, game_id)
    reserve_game_name(database_session, form.name)
    identical_game_id = find_game_id_by_identical_name(database_session, form.name)
    if identical_game_id not in (None, game.id):
        raise ConflictError(NAME_IN_USE_MESSAGE)
    if identical_game_id is None:
        # Any other text would let people rename a game to something unrelated.
        if game.id not in find_similar_game_ids(database_session, form.name):
            raise InvalidFieldError("name", "Ese nombre no se parece al de este juego.")
        # A game from BGG already has its official name.
        if form.is_correct_name and game.bgg_id is None:
            find_primary_name(database_session, game.id).kind = GameNameKind.MISSPELLING
            database_session.flush()
            add_game_name(database_session, game.id, form.name, GameNameKind.PRIMARY)
        else:
            add_game_name(database_session, game.id, form.name, GameNameKind.MISSPELLING)
        database_session.commit()
    return get_game_details(database_session, user, game.id)
