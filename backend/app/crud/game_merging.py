"""Moves everything that points to a repeated game to the one that stays."""

from sqlalchemy import delete, exists, func, literal, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session, aliased

from app.core.enums import GameNameKind
from app.models.game import GameExpansion, GameName
from app.models.game_lists import GAME_LIST_MODELS, CollectionItem, WishlistItem
from app.models.match import Match, MatchExpansion
from app.models.review import Review


def move_list_entries(database_session: Session, repeated_id: int, kept_id: int) -> None:
    """Whoever had both keeps one, and nobody wishes a game they own."""
    for model in GAME_LIST_MODELS.values():
        database_session.execute(
            insert(model)
            .from_select(
                ["user_id", "game_id", "added_at"],
                select(model.user_id, literal(kept_id), model.added_at).where(
                    model.game_id == repeated_id
                ),
            )
            .on_conflict_do_nothing()
        )
    owner_ids = select(CollectionItem.user_id).where(CollectionItem.game_id == kept_id)
    database_session.execute(
        delete(WishlistItem).where(
            WishlistItem.game_id == kept_id, WishlistItem.user_id.in_(owner_ids)
        )
    )


def move_reviews(database_session: Session, repeated_id: int, kept_id: int) -> None:
    """Whoever reviewed both keeps the most recent review."""
    moved_reviews = insert(Review).from_select(
        ["user_id", "game_id", "rating", "comment", "created_at", "updated_at"],
        select(
            Review.user_id,
            literal(kept_id),
            Review.rating,
            Review.comment,
            Review.created_at,
            Review.updated_at,
        ).where(Review.game_id == repeated_id),
    )
    database_session.execute(
        moved_reviews.on_conflict_do_update(
            index_elements=[Review.user_id, Review.game_id],
            set_={
                "rating": moved_reviews.excluded.rating,
                "comment": moved_reviews.excluded.comment,
                "updated_at": moved_reviews.excluded.updated_at,
            },
            where=moved_reviews.excluded.updated_at > Review.updated_at,
        )
    )


def move_matches(database_session: Session, repeated_id: int, kept_id: int) -> None:
    database_session.execute(
        update(Match).where(Match.game_id == repeated_id).values(game_id=kept_id)
    )
    database_session.execute(
        insert(MatchExpansion)
        .from_select(
            ["match_id", "expansion_game_id"],
            select(MatchExpansion.match_id, literal(kept_id)).where(
                MatchExpansion.expansion_game_id == repeated_id
            ),
        )
        .on_conflict_do_nothing()
    )
    # Unlike lists and reviews, these rows are not deleted together with the repeated game.
    database_session.execute(
        delete(MatchExpansion).where(MatchExpansion.expansion_game_id == repeated_id)
    )


def move_expansions(database_session: Session, repeated_id: int, kept_id: int) -> None:
    """If one was an expansion of the other, that link disappears."""
    for moved_links in (
        select(literal(kept_id), GameExpansion.expansion_game_id).where(
            GameExpansion.base_game_id == repeated_id, GameExpansion.expansion_game_id != kept_id
        ),
        select(GameExpansion.base_game_id, literal(kept_id)).where(
            GameExpansion.expansion_game_id == repeated_id, GameExpansion.base_game_id != kept_id
        ),
    ):
        database_session.execute(
            insert(GameExpansion)
            .from_select(["base_game_id", "expansion_game_id"], moved_links)
            .on_conflict_do_nothing()
        )


def move_names(database_session: Session, repeated_id: int, kept_id: int) -> None:
    """The other names stay hidden, but the game is still found with them."""
    kept_name = aliased(GameName)
    is_already_known = exists().where(
        kept_name.game_id == kept_id,
        func.normalize_game_name(kept_name.name) == func.normalize_game_name(GameName.name),
    )
    database_session.execute(
        insert(GameName).from_select(
            ["game_id", "name", "kind"],
            select(literal(kept_id), GameName.name, literal(GameNameKind.MISSPELLING.value)).where(
                GameName.game_id == repeated_id, ~is_already_known
            ),
        )
    )
