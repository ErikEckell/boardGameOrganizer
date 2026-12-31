"""create games"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "417cf5d096aa"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "games",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("year_published", sa.SmallInteger(), nullable=True),
        sa.Column("minimum_players", sa.SmallInteger(), nullable=True),
        sa.Column("maximum_players", sa.SmallInteger(), nullable=True),
        sa.Column("minimum_playing_minutes", sa.SmallInteger(), nullable=True),
        sa.Column("maximum_playing_minutes", sa.SmallInteger(), nullable=True),
        sa.Column(
            "default_match_mode",
            sa.Enum(
                "competitive",
                "cooperative",
                "team_based",
                name="default_match_mode",
                native_enum=False,
                create_constraint=True,
            ),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "minimum_players <= maximum_players", name=op.f("ck_games_players_in_order")
        ),
        sa.CheckConstraint("minimum_players >= 1", name=op.f("ck_games_minimum_players_positive")),
        sa.CheckConstraint(
            "minimum_playing_minutes <= maximum_playing_minutes",
            name=op.f("ck_games_playing_minutes_in_order"),
        ),
        sa.CheckConstraint(
            "minimum_playing_minutes >= 1", name=op.f("ck_games_minimum_playing_minutes_positive")
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_games")),
    )
    op.create_table(
        "game_names",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "primary",
                "alternative",
                "misspelling",
                name="kind",
                native_enum=False,
                create_constraint=True,
            ),
            nullable=False,
        ),
        sa.CheckConstraint("btrim(name) <> ''", name=op.f("ck_game_names_name_not_blank")),
        sa.ForeignKeyConstraint(
            ["game_id"], ["games.id"], name=op.f("fk_game_names_game_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_game_names")),
    )
    op.create_index("ix_game_names_game_id", "game_names", ["game_id"], unique=False)
    op.create_index(
        "uq_game_names_one_primary_per_game",
        "game_names",
        ["game_id"],
        unique=True,
        postgresql_where=sa.text("kind = 'primary'"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_game_names_one_primary_per_game",
        table_name="game_names",
        postgresql_where=sa.text("kind = 'primary'"),
    )
    op.drop_index("ix_game_names_game_id", table_name="game_names")
    op.drop_table("game_names")
    op.drop_table("games")
