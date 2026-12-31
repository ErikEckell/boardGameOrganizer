"""create groups"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "5e2f8b6d9a10"
down_revision: str | None = "c1d7a90e4f35"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


ACTION_CONSTRAINT = "ck_rate_limit_events_action"
PREVIOUS_ACTIONS = ("login", "registration", "password_reset_request")
ACTIONS = (*PREVIOUS_ACTIONS, "email_invitation")


def replace_allowed_actions(actions: tuple[str, ...]) -> None:
    allowed_values = ", ".join(f"'{action}'" for action in actions)
    op.drop_constraint(op.f(ACTION_CONSTRAINT), "rate_limit_events", type_="check")
    op.create_check_constraint(
        op.f(ACTION_CONSTRAINT), "rate_limit_events", f"action IN ({allowed_values})"
    )


def upgrade() -> None:
    replace_allowed_actions(ACTIONS)
    op.create_table(
        "groups",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("name", sa.String(length=60), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("btrim(name) <> ''", name=op.f("ck_groups_name_not_blank")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_groups")),
    )
    op.create_table(
        "group_invite_links",
        sa.Column("id", sa.BigInteger(), sa.Identity(always=False), nullable=False),
        sa.Column("group_id", sa.BigInteger(), nullable=False),
        sa.Column("created_by_user_id", sa.BigInteger(), nullable=False),
        sa.Column("code", sa.String(length=43), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("revoked_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(
            ["created_by_user_id"],
            ["users.id"],
            name=op.f("fk_group_invite_links_created_by_user_id"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["group_id"],
            ["groups.id"],
            name=op.f("fk_group_invite_links_group_id"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_group_invite_links")),
        sa.UniqueConstraint("code", name=op.f("uq_group_invite_links_code")),
    )
    op.create_index(
        op.f("ix_group_invite_links_group_id"), "group_invite_links", ["group_id"], unique=False
    )
    op.create_table(
        "group_members",
        sa.Column("group_id", sa.BigInteger(), nullable=False),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column(
            "role",
            sa.Enum("owner", "member", name="role", native_enum=False, create_constraint=True),
            nullable=False,
        ),
        sa.Column(
            "joined_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False
        ),
        sa.ForeignKeyConstraint(
            ["group_id"], ["groups.id"], name=op.f("fk_group_members_group_id"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["user_id"], ["users.id"], name=op.f("fk_group_members_user_id"), ondelete="CASCADE"
        ),
        sa.PrimaryKeyConstraint("group_id", "user_id", name=op.f("pk_group_members")),
    )
    op.create_index(op.f("ix_group_members_user_id"), "group_members", ["user_id"], unique=False)
    op.create_index(
        "uq_group_members_one_owner_per_group",
        "group_members",
        ["group_id"],
        unique=True,
        postgresql_where=sa.text("role = 'owner'"),
    )


def downgrade() -> None:
    op.execute("DELETE FROM rate_limit_events WHERE action = 'email_invitation'")
    replace_allowed_actions(PREVIOUS_ACTIONS)
    op.drop_index(
        "uq_group_members_one_owner_per_group",
        table_name="group_members",
        postgresql_where=sa.text("role = 'owner'"),
    )
    op.drop_index(op.f("ix_group_members_user_id"), table_name="group_members")
    op.drop_table("group_members")
    op.drop_index(op.f("ix_group_invite_links_group_id"), table_name="group_invite_links")
    op.drop_table("group_invite_links")
    op.drop_table("groups")
