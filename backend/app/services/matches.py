from collections.abc import Sequence

from sqlalchemy.orm import Session

from app.core.enums import GameList, MatchMode
from app.core.errors import ForbiddenError, InvalidFieldError, NotFoundError
from app.crud.game_lists import list_usernames_by_game
from app.crud.games import list_game_rows, list_game_rows_by_id
from app.crud.groups import list_ids_of_people_in_shared_groups, list_member_ids
from app.crud.matches import (
    are_expansions_of,
    delete_match,
    list_group_names,
    list_matches,
    save_match,
)
from app.crud.players import PlayerRow, list_available_player_rows, list_player_rows
from app.models.match import Match, MatchExpansion, MatchParticipant, MatchSide
from app.models.user import User
from app.schemas.game import GamePage, GameReference
from app.schemas.match import (
    AvailablePlayer,
    MatchForm,
    MatchPage,
    MatchPlayer,
    MatchSideSummary,
    MatchSummary,
    NamedItem,
)
from app.services.games import GAMES_PER_PAGE, build_game_summary
from app.services.groups import get_group_row

MATCHES_PER_PAGE = 30
MINIMUM_TEAMS = 2
MATCH_NOT_FOUND_MESSAGE = "No encontramos esta partida."


def list_available_game_owner_ids(
    database_session: Session, user: User, group_id: int | None
) -> set[int]:
    """In a group, its members. Otherwise, the person and everyone in their groups."""
    if group_id is None:
        return list_ids_of_people_in_shared_groups(database_session, user.id)
    get_group_row(database_session, user, group_id)
    return set(list_member_ids(database_session, group_id))


def list_available_games(
    database_session: Session, user: User, group_id: int | None, search: str | None
) -> GamePage:
    rows = list_game_rows(
        database_session,
        user_id=user.id,
        search=search.strip() if search else None,
        game_list=GameList.COLLECTION,
        list_owner_ids=list_available_game_owner_ids(database_session, user, group_id),
        limit=GAMES_PER_PAGE + 1,
        offset=0,
    )
    return GamePage(
        games=[build_game_summary(row) for row in rows[:GAMES_PER_PAGE]],
        has_more=len(rows) > GAMES_PER_PAGE,
    )


def list_available_players(
    database_session: Session, user: User, group_id: int | None
) -> list[AvailablePlayer]:
    if group_id is not None:
        get_group_row(database_session, user, group_id)
    return [
        AvailablePlayer(
            player_id=row.player_id,
            name=row.name,
            is_guest=row.is_guest,
            is_current_user=row.player_id == user.player_id,
        )
        for row in list_available_player_rows(database_session, user, group_id)
    ]


def check_sides(form: MatchForm) -> None:
    """Each mode groups its players in a different way."""
    player_ids = [player_id for side in form.sides for player_id in side.player_ids]
    if len(set(player_ids)) != len(player_ids):
        raise InvalidFieldError("sides", "Una persona está dos veces en la partida.")
    if form.mode is MatchMode.COOPERATIVE:
        if len(form.sides) != 1:
            raise InvalidFieldError("sides", "En un juego cooperativo ganan o pierden todos.")
        return
    if form.mode is MatchMode.COMPETITIVE and any(len(side.player_ids) > 1 for side in form.sides):
        raise InvalidFieldError("sides", "En un juego competitivo cada persona juega por separado.")
    if form.mode is MatchMode.TEAM_BASED and len(form.sides) < MINIMUM_TEAMS:
        raise InvalidFieldError("sides", "Forma al menos dos equipos.")
    # Someone who plays alone can lose, but between several there is always a winner.
    if len(form.sides) > 1 and not any(side.is_winner for side in form.sides):
        raise InvalidFieldError("sides", "Elige quién ganó.")


def check_availability(
    database_session: Session, user: User, form: MatchForm, saved_match: Match | None
) -> None:
    """What a saved match already had stays valid, even if someone left the group since then."""
    owner_ids = list_available_game_owner_ids(database_session, user, form.group_id)
    if saved_match is None or saved_match.game_id != form.game_id:
        owners = list_usernames_by_game(
            database_session, GameList.COLLECTION, owner_ids, [form.game_id]
        )
        if not owners:
            raise InvalidFieldError("game_id", "Elige un juego tuyo o de tus grupos.")
    if form.expansion_game_ids and not are_expansions_of(
        database_session, form.game_id, form.expansion_game_ids
    ):
        raise InvalidFieldError("expansion_game_ids", "Elige expansiones de este juego.")
    available_player_ids = {
        row.player_id for row in list_available_player_rows(database_session, user, form.group_id)
    }
    if saved_match is not None:
        available_player_ids.update(
            participant.player_id for side in saved_match.sides for participant in side.participants
        )
    if any(not available_player_ids.issuperset(side.player_ids) for side in form.sides):
        raise InvalidFieldError("sides", "Elige personas de tus grupos o invitados tuyos.")


def write_form_in_match(database_session: Session, match: Match, form: MatchForm) -> None:
    match.game_id = form.game_id
    match.group_id = form.group_id
    match.played_on = form.played_on
    match.duration_minutes = form.duration_minutes
    match.notes = form.notes
    match.mode = form.mode
    match.sides = []
    match.expansions = []
    # The previous rows must be gone before adding others with the same keys.
    save_match(database_session, match)
    match.expansions = [
        MatchExpansion(expansion_game_id=game_id)
        for game_id in dict.fromkeys(form.expansion_game_ids)
    ]
    match.sides = [
        MatchSide(
            name=side.name,
            score=side.score,
            is_winner=side.is_winner,
            participants=[
                MatchParticipant(match_id=match.id, player_id=player_id)
                for player_id in side.player_ids
            ],
        )
        for side in form.sides
    ]
    save_match(database_session, match)


def build_match_player(row: PlayerRow, user: User) -> MatchPlayer:
    return MatchPlayer(
        player_id=row.player_id,
        name=row.name,
        is_guest=row.is_guest,
        can_invite=row.guest_creator_id == user.id,
    )


def find_result(match: Match, player_id: int) -> bool | None:
    for side in match.sides:
        if any(participant.player_id == player_id for participant in side.participants):
            return side.is_winner
    return None


def build_match_summaries(
    database_session: Session, user: User, matches: Sequence[Match]
) -> list[MatchSummary]:
    game_ids = {match.game_id for match in matches} | {
        expansion.expansion_game_id for match in matches for expansion in match.expansions
    }
    players = list_player_rows(
        database_session,
        {
            participant.player_id
            for match in matches
            for side in match.sides
            for participant in side.participants
        },
    )
    game_rows = {
        row.game.id: row for row in list_game_rows_by_id(database_session, user.id, list(game_ids))
    }
    group_names = list_group_names(
        database_session, {match.group_id for match in matches if match.group_id is not None}
    )
    return [
        MatchSummary(
            id=match.id,
            game=GameReference(
                id=match.game_id,
                name=game_rows[match.game_id].name,
                thumbnail_url=game_rows[match.game_id].game.thumbnail_url,
            ),
            group=(
                NamedItem(id=match.group_id, name=group_names[match.group_id])
                if match.group_id is not None
                else None
            ),
            played_on=match.played_on,
            duration_minutes=match.duration_minutes,
            notes=match.notes,
            mode=match.mode,
            sides=[
                MatchSideSummary(
                    name=side.name,
                    score=float(side.score) if side.score is not None else None,
                    is_winner=side.is_winner,
                    players=sorted(
                        (
                            build_match_player(players[participant.player_id], user)
                            for participant in side.participants
                        ),
                        key=lambda player: player.name.lower(),
                    ),
                )
                for side in match.sides
            ],
            expansions=[
                NamedItem(
                    id=expansion.expansion_game_id,
                    name=game_rows[expansion.expansion_game_id].name,
                )
                for expansion in match.expansions
            ],
            is_won=find_result(match, user.player_id),
            can_edit=match.created_by_user_id == user.id,
        )
        for match in matches
    ]


def list_match_page(
    database_session: Session,
    user: User,
    group_id: int | None,
    game_id: int | None,
    page_number: int,
) -> MatchPage:
    if group_id is not None:
        get_group_row(database_session, user, group_id)
    matches = list_matches(
        database_session,
        user,
        group_id=group_id,
        game_id=game_id,
        limit=MATCHES_PER_PAGE + 1,
        offset=(page_number - 1) * MATCHES_PER_PAGE,
    )
    return MatchPage(
        matches=build_match_summaries(database_session, user, matches[:MATCHES_PER_PAGE]),
        has_more=len(matches) > MATCHES_PER_PAGE,
    )


def get_visible_match(database_session: Session, user: User, match_id: int) -> Match:
    matches = list_matches(database_session, user, match_id=match_id)
    if not matches:
        raise NotFoundError(MATCH_NOT_FOUND_MESSAGE)
    return matches[0]


def get_editable_match(database_session: Session, user: User, match_id: int) -> Match:
    match = get_visible_match(database_session, user, match_id)
    if match.created_by_user_id != user.id:
        raise ForbiddenError("Solo quien registró esta partida puede cambiarla.")
    return match


def get_match(database_session: Session, user: User, match_id: int) -> MatchSummary:
    match = get_visible_match(database_session, user, match_id)
    return build_match_summaries(database_session, user, [match])[0]


def add_match(database_session: Session, user: User, form: MatchForm) -> MatchSummary:
    check_sides(form)
    check_availability(database_session, user, form, saved_match=None)
    match = Match(created_by_user_id=user.id)
    write_form_in_match(database_session, match, form)
    database_session.commit()
    return build_match_summaries(database_session, user, [match])[0]


def update_match(
    database_session: Session, user: User, match_id: int, form: MatchForm
) -> MatchSummary:
    match = get_editable_match(database_session, user, match_id)
    check_sides(form)
    check_availability(database_session, user, form, saved_match=match)
    write_form_in_match(database_session, match, form)
    database_session.commit()
    return build_match_summaries(database_session, user, [match])[0]


def remove_match(database_session: Session, user: User, match_id: int) -> None:
    get_editable_match(database_session, user, match_id)
    delete_match(database_session, match_id)
    database_session.commit()
