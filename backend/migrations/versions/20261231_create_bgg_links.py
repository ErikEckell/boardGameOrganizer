"""create bgg links"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "b7e2c49a5d13"
down_revision: str | None = "3d9e6b1c8f47"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ACTION_CONSTRAINT = "ck_rate_limit_events_action"
PREVIOUS_ACTIONS = "'login', 'registration', 'password_reset_request', 'email_invitation'"


def replace_allowed_actions(actions: str) -> None:
    op.drop_constraint(op.f(ACTION_CONSTRAINT), "rate_limit_events", type_="check")
    op.create_check_constraint(
        op.f(ACTION_CONSTRAINT), "rate_limit_events", f"action IN ({actions})"
    )


def upgrade() -> None:
    replace_allowed_actions(f"{PREVIOUS_ACTIONS}, 'bgg_request'")
    op.add_column("games", sa.Column("bgg_id", sa.Integer(), nullable=True))
    op.add_column("games", sa.Column("description", sa.Text(), nullable=True))
    op.add_column("games", sa.Column("minimum_age", sa.SmallInteger(), nullable=True))
    op.add_column("games", sa.Column("complexity_weight", sa.Numeric(3, 2), nullable=True))
    op.add_column("games", sa.Column("bgg_average_rating", sa.Numeric(4, 2), nullable=True))
    op.add_column("games", sa.Column("cover_image_url", sa.String(length=500), nullable=True))
    op.add_column("games", sa.Column("thumbnail_url", sa.String(length=500), nullable=True))
    op.add_column("games", sa.Column("bgg_synced_at", sa.DateTime(timezone=True), nullable=True))
    op.create_unique_constraint(op.f("uq_games_bgg_id"), "games", ["bgg_id"])
    op.add_column(
        "game_names",
        sa.Column(
            "source",
            sa.Enum("user", "bgg", name="source", native_enum=False, create_constraint=True),
            server_default="user",
            nullable=False,
        ),
    )
    op.create_table(
        "mechanics",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("bgg_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=100), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_mechanics")),
        sa.UniqueConstraint("bgg_id", name=op.f("uq_mechanics_bgg_id")),
    )
    op.create_table(
        "game_mechanics",
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("mechanic_id", sa.BigInteger(), nullable=False),
        sa.ForeignKeyConstraint(
            ["game_id"], ["games.id"], name=op.f("fk_game_mechanics_game_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["mechanic_id"],
            ["mechanics.id"],
            name=op.f("fk_game_mechanics_mechanic_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("game_id", "mechanic_id", name=op.f("pk_game_mechanics")),
    )
    op.create_index(op.f("ix_game_mechanics_mechanic_id"), "game_mechanics", ["mechanic_id"])
    op.create_table(
        "bgg_pending_links",
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "status",
            sa.Enum(
                "pending",
                "needs_confirmation",
                "dismissed",
                name="status",
                native_enum=False,
                create_constraint=True,
            ),
            server_default="pending",
            nullable=False,
        ),
        sa.Column("attempt_count", sa.SmallInteger(), server_default="0", nullable=False),
        sa.Column("last_attempt_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["game_id"],
            ["games.id"],
            name=op.f("fk_bgg_pending_links_game_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("game_id", name=op.f("pk_bgg_pending_links")),
    )
    op.create_table(
        "bgg_candidates",
        sa.Column("bgg_id", sa.Integer(), autoincrement=False, nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("year_published", sa.SmallInteger(), nullable=True),
        sa.Column("thumbnail_url", sa.String(length=500), nullable=True),
        sa.PrimaryKeyConstraint("bgg_id", name=op.f("pk_bgg_candidates")),
    )
    op.create_table(
        "bgg_link_candidates",
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("bgg_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(
            ["bgg_id"],
            ["bgg_candidates.bgg_id"],
            name=op.f("fk_bgg_link_candidates_bgg_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["game_id"],
            ["bgg_pending_links.game_id"],
            name=op.f("fk_bgg_link_candidates_game_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("game_id", "bgg_id", name=op.f("pk_bgg_link_candidates")),
    )
    op.create_index(op.f("ix_bgg_link_candidates_bgg_id"), "bgg_link_candidates", ["bgg_id"])
    op.create_table(
        "hand_written_details",
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("name_id", sa.BigInteger(), nullable=False),
        sa.Column("year_published", sa.SmallInteger(), nullable=True),
        sa.Column("minimum_players", sa.SmallInteger(), nullable=True),
        sa.Column("maximum_players", sa.SmallInteger(), nullable=True),
        sa.Column("minimum_playing_minutes", sa.SmallInteger(), nullable=True),
        sa.Column("maximum_playing_minutes", sa.SmallInteger(), nullable=True),
        sa.Column("is_link_accepted", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(
            ["game_id"],
            ["games.id"],
            name=op.f("fk_hand_written_details_game_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["name_id"],
            ["game_names.id"],
            name=op.f("fk_hand_written_details_name_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("game_id", name=op.f("pk_hand_written_details")),
        sa.UniqueConstraint("name_id", name=op.f("uq_hand_written_details_name_id")),
    )
    # Every game until now was added by hand.
    op.execute("INSERT INTO bgg_pending_links (game_id) SELECT id FROM games")


def downgrade() -> None:
    op.drop_table("hand_written_details")
    op.drop_index(op.f("ix_bgg_link_candidates_bgg_id"), table_name="bgg_link_candidates")
    op.drop_table("bgg_link_candidates")
    op.drop_table("bgg_candidates")
    op.drop_table("bgg_pending_links")
    op.drop_index(op.f("ix_game_mechanics_mechanic_id"), table_name="game_mechanics")
    op.drop_table("game_mechanics")
    op.drop_table("mechanics")
    op.drop_column("game_names", "source")
    op.drop_constraint(op.f("uq_games_bgg_id"), "games", type_="unique")
    for column in (
        "bgg_synced_at",
        "thumbnail_url",
        "cover_image_url",
        "bgg_average_rating",
        "complexity_weight",
        "minimum_age",
        "description",
        "bgg_id",
    ):
        op.drop_column("games", column)
    op.execute("DELETE FROM rate_limit_events WHERE action = 'bgg_request'")
    replace_allowed_actions(PREVIOUS_ACTIONS)
