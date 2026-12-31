from collections.abc import Collection, Sequence
from dataclasses import dataclass

from sqlalchemy import (
    ColumnElement,
    Select,
    case,
    delete,
    exists,
    func,
    literal,
    or_,
    select,
)
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, aliased

from app.core.enums import GameDifficulty, GameList, GameNameKind, MatchMode
from app.models.game import Game, GameExpansion, GameName
from app.models.game_lists import GAME_LIST_MODELS

IDENTICAL_RELEVANCE = 3
STARTS_WITH_RELEVANCE = 2
CONTAINS_RELEVANCE = 1
MINIMUM_SEARCH_SIMILARITY = 0.4
# The Postgres levenshtein function does not accept longer texts.
MAXIMUM_LEVENSHTEIN_BYTES = 255

# Complexity of BGG from which a game is no longer easy, and from which it is hard.
MEDIUM_COMPLEXITY = 2
HARD_COMPLEXITY = 3

PrimaryName = aliased(GameName)


@dataclass(frozen=True)
class GameRow:
    """A game with everything a card shows about it, from the point of view of one person."""

    game: Game
    name: str
    is_expansion: bool
    is_in_collection: bool
    is_favorite: bool
    is_in_wishlist: bool


@dataclass(frozen=True)
class SimilarName:
    game_id: int
    name: str


def _is_in_any_list(game_list: GameList, user_ids: Collection[int]) -> ColumnElement[bool]:
    model = GAME_LIST_MODELS[game_list]
    return exists().where(model.user_id.in_(user_ids), model.game_id == Game.id)


def _is_in_list(game_list: GameList, user_id: int) -> ColumnElement[bool]:
    return _is_in_any_list(game_list, [user_id])


def _select_game_rows(user_id: int) -> Select[Game, str, bool, bool, bool, bool]:
    return select(
        Game,
        PrimaryName.name,
        exists().where(GameExpansion.expansion_game_id == Game.id),
        _is_in_list(GameList.COLLECTION, user_id),
        _is_in_list(GameList.FAVORITES, user_id),
        _is_in_list(GameList.WISHLIST, user_id),
    ).join(
        PrimaryName,
        (PrimaryName.game_id == Game.id) & (PrimaryName.kind == GameNameKind.PRIMARY),
    )


def _read_game_rows(
    database_session: Session, statement: Select[Game, str, bool, bool, bool, bool]
) -> list[GameRow]:
    return [GameRow(*row) for row in database_session.execute(statement)]


def list_game_rows(
    database_session: Session,
    *,
    user_id: int,
    search: str | None,
    game_list: GameList | None,
    list_owner_ids: Collection[int],
    limit: int,
    offset: int,
) -> list[GameRow]:
    """With a list, only shows the games that any of its owners has in it."""
    statement = _select_game_rows(user_id)
    if game_list is not None:
        statement = statement.where(_is_in_any_list(game_list, list_owner_ids))
    if search:
        searched_name = func.normalize_game_name(search)
        catalog_name = func.normalize_game_name(GameName.name)
        name_similarity = func.similarity(catalog_name, searched_name)
        relevance = case(
            (catalog_name == searched_name, literal(IDENTICAL_RELEVANCE)),
            (func.starts_with(catalog_name, searched_name), literal(STARTS_WITH_RELEVANCE)),
            (func.strpos(catalog_name, searched_name) > 0, literal(CONTAINS_RELEVANCE)),
            else_=name_similarity,
        )
        matches = (
            select(GameName.game_id, func.max(relevance).label("relevance"))
            .where(
                or_(
                    func.strpos(catalog_name, searched_name) > 0,
                    name_similarity >= MINIMUM_SEARCH_SIMILARITY,
                )
            )
            .group_by(GameName.game_id)
            .subquery()
        )
        statement = statement.join(matches, matches.c.game_id == Game.id).order_by(
            matches.c.relevance.desc()
        )
    statement = statement.order_by(func.lower(PrimaryName.name), Game.id)
    return _read_game_rows(database_session, statement.limit(limit).offset(offset))


def list_game_rows_by_id(
    database_session: Session, user_id: int, game_ids: Sequence[int]
) -> list[GameRow]:
    return _read_game_rows(
        database_session,
        _select_game_rows(user_id)
        .where(Game.id.in_(game_ids))
        .order_by(func.lower(PrimaryName.name), Game.id),
    )


def _has_difficulty(difficulty: GameDifficulty) -> ColumnElement[bool]:
    weight = Game.complexity_weight.expression
    match difficulty:
        case GameDifficulty.EASY:
            return weight < MEDIUM_COMPLEXITY
        case GameDifficulty.MEDIUM:
            return (weight >= MEDIUM_COMPLEXITY) & (weight < HARD_COMPLEXITY)
        case GameDifficulty.HARD:
            return weight >= HARD_COMPLEXITY


def list_playable_game_rows(
    database_session: Session,
    *,
    user_id: int,
    owner_ids: Collection[int],
    player_count: int | None,
    available_minutes: int | None,
    match_mode: MatchMode | None,
    difficulty: GameDifficulty | None,
) -> list[GameRow]:
    """Games that fit. An unknown value never leaves a game out, and expansions are not alone."""
    statement = _select_game_rows(user_id).where(
        _is_in_any_list(GameList.COLLECTION, owner_ids),
        ~exists().where(GameExpansion.expansion_game_id == Game.id),
    )
    if player_count is not None:
        statement = statement.where(
            func.coalesce(Game.minimum_players, player_count) <= player_count,
            func.coalesce(Game.maximum_players, player_count) >= player_count,
        )
    if available_minutes is not None:
        longest_time = func.coalesce(
            Game.maximum_playing_minutes, Game.minimum_playing_minutes, available_minutes
        )
        statement = statement.where(longest_time <= available_minutes)
    if match_mode is not None:
        statement = statement.where(Game.default_match_mode == match_mode)
    if difficulty is not None:
        statement = statement.where(
            or_(Game.complexity_weight.is_(None), _has_difficulty(difficulty))
        )
    return _read_game_rows(
        database_session, statement.order_by(func.lower(PrimaryName.name), Game.id)
    )


def list_expansion_ids(database_session: Session, base_game_id: int) -> Sequence[int]:
    return database_session.scalars(
        select(GameExpansion.expansion_game_id).where(GameExpansion.base_game_id == base_game_id)
    ).all()


def list_base_game_ids(database_session: Session, expansion_game_id: int) -> Sequence[int]:
    return database_session.scalars(
        select(GameExpansion.base_game_id).where(
            GameExpansion.expansion_game_id == expansion_game_id
        )
    ).all()


def replace_base_game(
    database_session: Session, expansion_game_id: int, base_game_id: int | None
) -> None:
    database_session.execute(
        delete(GameExpansion).where(GameExpansion.expansion_game_id == expansion_game_id)
    )
    if base_game_id is not None:
        database_session.add(
            GameExpansion(base_game_id=base_game_id, expansion_game_id=expansion_game_id)
        )
        database_session.flush()


def add_expansion_links(database_session: Session, links: Collection[tuple[int, int]]) -> None:
    """Each link has the base game first. Those that already exist stay as they are."""
    if links:
        database_session.execute(
            insert(GameExpansion)
            .values(
                [
                    {"base_game_id": base_game_id, "expansion_game_id": expansion_game_id}
                    for base_game_id, expansion_game_id in links
                ]
            )
            .on_conflict_do_nothing()
        )


def find_game(database_session: Session, game_id: int) -> Game | None:
    return database_session.get(Game, game_id)


def reserve_game_name(database_session: Session, name: str) -> None:
    """Until the transaction ends, nobody else can add a game with the same normalized name."""
    normalized_name = func.normalize_game_name(name)
    database_session.execute(
        select(func.pg_advisory_xact_lock(func.hashtextextended(normalized_name, 0)))
    )


def find_game_id_by_identical_name(database_session: Session, name: str) -> int | None:
    return database_session.scalar(
        select(GameName.game_id)
        .where(func.normalize_game_name(GameName.name) == func.normalize_game_name(name))
        .order_by(GameName.game_id)
        .limit(1)
    )


def list_unlinked_game_ids(
    database_session: Session, game_ids: Collection[int], identical_name: str
) -> list[int]:
    """Games without data from BGG: those with that name first, and then those of the list."""
    has_identical_name = exists().where(
        GameName.game_id == Game.id,
        func.normalize_game_name(GameName.name) == func.normalize_game_name(identical_name),
    )
    return list(
        database_session.scalars(
            select(Game.id)
            .where(Game.bgg_id.is_(None), or_(Game.id.in_(game_ids), has_identical_name))
            .order_by(has_identical_name.desc(), Game.id)
        )
    )


def list_similar_names(
    database_session: Session,
    name: str,
    *,
    minimum_similarity: float,
    maximum_typing_errors: int,
) -> list[SimilarName]:
    """Trigrams compare long names well, and counting changed letters works for short ones."""
    searched_name = func.normalize_game_name(name)
    catalog_name = func.normalize_game_name(GameName.name)
    name_similarity = func.similarity(catalog_name, searched_name)
    longest_name_bytes = func.greatest(
        func.octet_length(catalog_name), func.octet_length(searched_name)
    )
    typing_errors = case(
        (
            longest_name_bytes <= MAXIMUM_LEVENSHTEIN_BYTES,
            func.levenshtein(catalog_name, searched_name),
        ),
        else_=None,
    )
    statement = (
        select(GameName.game_id, GameName.name)
        .where(
            catalog_name != searched_name,
            or_(
                name_similarity >= minimum_similarity,
                typing_errors <= maximum_typing_errors,
            ),
        )
        .order_by(name_similarity.desc(), GameName.id)
    )
    return [SimilarName(*row) for row in database_session.execute(statement)]


def find_primary_name(database_session: Session, game_id: int) -> GameName:
    return database_session.scalars(
        select(GameName).where(GameName.game_id == game_id, GameName.kind == GameNameKind.PRIMARY)
    ).one()


def add_game_name(database_session: Session, game_id: int, name: str, kind: GameNameKind) -> None:
    database_session.add(GameName(game_id=game_id, name=name, kind=kind))
    database_session.flush()


def list_primary_names(database_session: Session) -> set[str]:
    statement = select(GameName.name).where(GameName.kind == GameNameKind.PRIMARY)
    return set(database_session.scalars(statement))


def add_games(database_session: Session, games: Sequence[Game]) -> None:
    database_session.add_all(games)
    database_session.flush()


def lock_games(database_session: Session, game_ids: Collection[int]) -> set[int]:
    """Always in the same order, so two changes at once wait instead of blocking each other."""
    return set(
        database_session.scalars(
            select(Game.id).where(Game.id.in_(game_ids)).order_by(Game.id).with_for_update()
        )
    )


def delete_game(database_session: Session, game_id: int) -> None:
    database_session.execute(delete(Game).where(Game.id == game_id))
