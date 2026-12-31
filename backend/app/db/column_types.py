from enum import StrEnum

from sqlalchemy import Enum


def build_enum_column_type(enum_class: type[StrEnum], constraint_name: str) -> Enum:
    """Stores the readable value as text, limited by a check that is easy to change later."""
    return Enum(
        enum_class,
        name=constraint_name,
        native_enum=False,
        create_constraint=True,
        values_callable=lambda members: [member.value for member in members],
    )
