"""create matches"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "8a4c1f7e2b63"
down_revision: str | None = "5e2f8b6d9a10"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


PURPOSE_CONSTRAINT = "ck_email_action_tokens_purpose"
TARGET_CONSTRAINT = "ck_email_action_tokens_target_matches_purpose"


def upgrade() -> None:
    op.create_table(
        "guests",
        sa.Column("player_id", sa.BigInteger(), nullable=False),
        sa.Column("created_by_user_id", sa.BigInteger(), nullable=False),
        sa.Column("name", sa.String(length=50), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("btrim(name) <> ''", name=op.f("ck_guests_name_not_blank")),
        sa.ForeignKeyConstraint(
            ["created_by_user_id"],
            ["users.id"],
            name=op.f("fk_guests_created_by_user_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["player_id"], ["players.id"], name=op.f("fk_guests_player_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("player_id", name=op.f("pk_guests")),
    )
    op.create_index(
        "uq_guests_name_per_creator",
        "guests",
        ["created_by_user_id", sa.literal_column("lower(name)")],
        unique=True,
    )
    op.create_table(
        "matches",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("game_id", sa.BigInteger(), nullable=False),
        sa.Column("group_id", sa.BigInteger(), nullable=True),
        sa.Column("created_by_user_id", sa.BigInteger(), nullable=False),
        sa.Column("played_on", sa.Date(), nullable=False),
        sa.Column("duration_minutes", sa.SmallInteger(), nullable=True),
        sa.Column("notes", sa.String(length=2000), nullable=True),
        sa.Column(
            "mode",
            sa.Enum(
                "competitive",
                "cooperative",
                "team_based",
                name="mode",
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
            "duration_minutes >= 1", name=op.f("ck_matches_duration_minutes_positive")
        ),
        sa.ForeignKeyConstraint(
            ["created_by_user_id"], ["users.id"], name=op.f("fk_matches_created_by_user_id")
        ),
        sa.ForeignKeyConstraint(["game_id"], ["games.id"], name=op.f("fk_matches_game_id")),
        sa.ForeignKeyConstraint(
            ["group_id"], ["groups.id"], name=op.f("fk_matches_group_id"), ondelete="SET NULL"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_matches")),
    )
    op.create_index(
        op.f("ix_matches_created_by_user_id"), "matches", ["created_by_user_id"], unique=False
    )
    op.create_index(op.f("ix_matches_game_id"), "matches", ["game_id"], unique=False)
    op.create_index(op.f("ix_matches_group_id"), "matches", ["group_id"], unique=False)
    op.create_index("ix_matches_played_on", "matches", ["played_on", "id"], unique=False)
    op.create_table(
        "match_expansions",
        sa.Column("match_id", sa.BigInteger(), nullable=False),
        sa.Column("expansion_game_id", sa.BigInteger(), nullable=False),
        sa.ForeignKeyConstraint(
            ["expansion_game_id"], ["games.id"], name=op.f("fk_match_expansions_expansion_game_id")
        ),
        sa.ForeignKeyConstraint(
            ["match_id"],
            ["matches.id"],
            name=op.f("fk_match_expansions_match_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("match_id", "expansion_game_id", name=op.f("pk_match_expansions")),
    )
    op.create_index(
        op.f("ix_match_expansions_expansion_game_id"),
        "match_expansions",
        ["expansion_game_id"],
        unique=False,
    )
    op.create_table(
        "match_sides",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("match_id", sa.BigInteger(), nullable=False),
        sa.Column("name", sa.String(length=40), nullable=True),
        sa.Column("score", sa.Numeric(precision=9, scale=2), nullable=True),
        sa.Column("is_winner", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(
            ["match_id"], ["matches.id"], name=op.f("fk_match_sides_match_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_match_sides")),
        sa.UniqueConstraint("id", "match_id", name=op.f("uq_match_sides_id_match_id")),
    )
    op.create_index(op.f("ix_match_sides_match_id"), "match_sides", ["match_id"], unique=False)
    op.create_table(
        "match_participants",
        sa.Column("match_id", sa.BigInteger(), nullable=False),
        sa.Column("player_id", sa.BigInteger(), nullable=False),
        sa.Column("side_id", sa.BigInteger(), nullable=False),
        sa.ForeignKeyConstraint(
            ["player_id"], ["players.id"], name=op.f("fk_match_participants_player_id")
        ),
        sa.ForeignKeyConstraint(
            ["side_id", "match_id"],
            ["match_sides.id", "match_sides.match_id"],
            name=op.f("fk_match_participants_side_id_match_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("match_id", "player_id", name=op.f("pk_match_participants")),
    )
    op.create_index(
        op.f("ix_match_participants_player_id"), "match_participants", ["player_id"], unique=False
    )
    op.create_index(
        op.f("ix_match_participants_side_id"), "match_participants", ["side_id"], unique=False
    )
    op.add_column(
        "email_action_tokens", sa.Column("guest_player_id", sa.BigInteger(), nullable=True)
    )
    op.drop_constraint(op.f(PURPOSE_CONSTRAINT), "email_action_tokens", type_="check")
    op.alter_column(
        "email_action_tokens", "purpose", existing_type=sa.String(14), type_=sa.String(16)
    )
    op.alter_column("email_action_tokens", "user_id", existing_type=sa.BIGINT(), nullable=True)
    op.create_index(
        op.f("ix_email_action_tokens_guest_player_id"),
        "email_action_tokens",
        ["guest_player_id"],
        unique=False,
    )
    op.create_foreign_key(
        op.f("fk_email_action_tokens_guest_player_id"),
        "email_action_tokens",
        "guests",
        ["guest_player_id"],
        ["player_id"],
        ondelete="CASCADE",
    )
    op.create_check_constraint(
        op.f(PURPOSE_CONSTRAINT),
        "email_action_tokens",
        "purpose IN ('password_reset', 'guest_invitation')",
    )
    op.create_check_constraint(
        op.f(TARGET_CONSTRAINT),
        "email_action_tokens",
        "(purpose = 'password_reset' AND user_id IS NOT NULL AND guest_player_id IS NULL)"
        " OR (purpose = 'guest_invitation'"
        " AND guest_player_id IS NOT NULL AND user_id IS NULL)",
    )


def downgrade() -> None:
    op.execute("DELETE FROM email_action_tokens WHERE purpose = 'guest_invitation'")
    op.drop_constraint(op.f(TARGET_CONSTRAINT), "email_action_tokens", type_="check")
    op.drop_constraint(op.f(PURPOSE_CONSTRAINT), "email_action_tokens", type_="check")
    op.drop_constraint(
        op.f("fk_email_action_tokens_guest_player_id"), "email_action_tokens", type_="foreignkey"
    )
    op.drop_index(op.f("ix_email_action_tokens_guest_player_id"), table_name="email_action_tokens")
    op.alter_column("email_action_tokens", "user_id", existing_type=sa.BIGINT(), nullable=False)
    op.alter_column(
        "email_action_tokens", "purpose", existing_type=sa.String(16), type_=sa.String(14)
    )
    op.create_check_constraint(
        op.f(PURPOSE_CONSTRAINT), "email_action_tokens", "purpose IN ('password_reset')"
    )
    op.drop_column("email_action_tokens", "guest_player_id")
    op.drop_index(op.f("ix_match_participants_side_id"), table_name="match_participants")
    op.drop_index(op.f("ix_match_participants_player_id"), table_name="match_participants")
    op.drop_table("match_participants")
    op.drop_index(op.f("ix_match_sides_match_id"), table_name="match_sides")
    op.drop_table("match_sides")
    op.drop_index(op.f("ix_match_expansions_expansion_game_id"), table_name="match_expansions")
    op.drop_table("match_expansions")
    op.drop_index("ix_matches_played_on", table_name="matches")
    op.drop_index(op.f("ix_matches_group_id"), table_name="matches")
    op.drop_index(op.f("ix_matches_game_id"), table_name="matches")
    op.drop_index(op.f("ix_matches_created_by_user_id"), table_name="matches")
    op.drop_table("matches")
    op.drop_index("uq_guests_name_per_creator", table_name="guests")
    op.drop_table("guests")
