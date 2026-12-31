from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, declared_attr, mapped_column

from app.core.enums import GameList
from app.db.base import Base


class GameListEntry:
    """What the three lists share. The key makes it impossible to add a game twice."""

    @declared_attr
    @classmethod
    def user_id(cls) -> Mapped[int]:
        return mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)

    @declared_attr
    @classmethod
    def game_id(cls) -> Mapped[int]:
        return mapped_column(
            ForeignKey("games.id", ondelete="CASCADE"), primary_key=True, index=True
        )

    @declared_attr
    @classmethod
    def added_at(cls) -> Mapped[datetime]:
        return mapped_column(DateTime(timezone=True), server_default=func.now())


class CollectionItem(GameListEntry, Base):
    __tablename__ = "collection_items"


class FavoriteGame(GameListEntry, Base):
    __tablename__ = "favorite_games"


class WishlistItem(GameListEntry, Base):
    __tablename__ = "wishlist_items"


type GameListModel = type[CollectionItem] | type[FavoriteGame] | type[WishlistItem]

GAME_LIST_MODELS: dict[GameList, GameListModel] = {
    GameList.COLLECTION: CollectionItem,
    GameList.FAVORITES: FavoriteGame,
    GameList.WISHLIST: WishlistItem,
}
