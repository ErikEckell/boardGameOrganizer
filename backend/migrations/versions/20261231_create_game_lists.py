"""create game lists"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c1d7a90e4f35"
down_revision: str | None = "b04af2d98b98"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


# Always in the public schema, where every other schema of the database can find them.
EXTENSIONS = ("unaccent", "pg_trgm", "fuzzystrmatch")

# Postgres does not let an index use "unaccent" directly, because its dictionary could change.
# A name made only of symbols keeps them, so two of those names are never taken as the same.
CREATE_NORMALIZE_GAME_NAME = """
CREATE FUNCTION normalize_game_name(name text) RETURNS text
LANGUAGE sql IMMUTABLE STRICT PARALLEL SAFE
RETURN coalesce(
    nullif(
        regexp_replace(
            lower(public.unaccent('public.unaccent'::regdictionary, name)),
            '[^[:alnum:]]+', '', 'g'
        ),
        ''
    ),
    lower(btrim(name))
)
"""


def upgrade() -> None:
    for extension in EXTENSIONS:
        op.execute(f"CREATE EXTENSION IF NOT EXISTS {extension} WITH SCHEMA public")
    op.execute(CREATE_NORMALIZE_GAME_NAME)
    op.create_table(
        "collection_items",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "added_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["game_id"], ["games.id"], name=op.f("fk_collection_items_game_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_collection_items_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", "game_id", name=op.f("pk_collection_items")),
    )
    op.create_index(
        op.f("ix_collection_items_game_id"), "collection_items", ["game_id"], unique=False
    )
    op.create_table(
        "favorite_games",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "added_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["game_id"], ["games.id"], name=op.f("fk_favorite_games_game_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_favorite_games_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", "game_id", name=op.f("pk_favorite_games")),
    )
    op.create_index(op.f("ix_favorite_games_game_id"), "favorite_games", ["game_id"], unique=False)
    op.create_table(
        "game_expansions",
        sa.Column("base_game_id", sa.BigInteger(), nullable=False),
        sa.Column("expansion_game_id", sa.BigInteger(), nullable=False),
        sa.CheckConstraint(
            "base_game_id <> expansion_game_id",
            name=op.f("ck_game_expansions_not_its_own_expansion"),
        ),
        sa.ForeignKeyConstraint(
            ["base_game_id"],
            ["games.id"],
            name=op.f("fk_game_expansions_base_game_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["expansion_game_id"],
            ["games.id"],
            name=op.f("fk_game_expansions_expansion_game_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint(
            "base_game_id", "expansion_game_id", name=op.f("pk_game_expansions")
        ),
    )
    op.create_index(
        op.f("ix_game_expansions_expansion_game_id"),
        "game_expansions",
        ["expansion_game_id"],
        unique=False,
    )
    op.create_table(
        "wishlist_items",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "added_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["game_id"], ["games.id"], name=op.f("fk_wishlist_items_game_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_wishlist_items_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("user_id", "game_id", name=op.f("pk_wishlist_items")),
    )
    op.create_index(op.f("ix_wishlist_items_game_id"), "wishlist_items", ["game_id"], unique=False)
    op.create_index(
        "ix_game_names_normalized",
        "game_names",
        [sa.literal_column("normalize_game_name(name)")],
        unique=False,
    )
    op.add_column("games", sa.Column("created_by_user_id", sa.BigInteger(), nullable=True))
    op.create_index(
        op.f("ix_games_created_by_user_id"), "games", ["created_by_user_id"], unique=False
    )
    op.create_foreign_key(
        op.f("fk_games_created_by_user_id"),
        "games",
        "users",
        ["created_by_user_id"],
        ["id"],
        ondelete="SET NULL",
    )


def downgrade() -> None:
    op.drop_constraint(op.f("fk_games_created_by_user_id"), "games", type_="foreignkey")
    op.drop_index(op.f("ix_games_created_by_user_id"), table_name="games")
    op.drop_column("games", "created_by_user_id")
    op.drop_index("ix_game_names_normalized", table_name="game_names")
    op.drop_index(op.f("ix_wishlist_items_game_id"), table_name="wishlist_items")
    op.drop_table("wishlist_items")
    op.drop_index(op.f("ix_game_expansions_expansion_game_id"), table_name="game_expansions")
    op.drop_table("game_expansions")
    op.drop_index(op.f("ix_favorite_games_game_id"), table_name="favorite_games")
    op.drop_table("favorite_games")
    op.drop_index(op.f("ix_collection_items_game_id"), table_name="collection_items")
    op.drop_table("collection_items")
    # The extensions stay, because something else could be using them.
    op.execute("DROP FUNCTION normalize_game_name(text)")
