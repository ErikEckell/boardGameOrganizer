"""Adds the sample games: python -m app.commands.add_sample_games"""

from sqlalchemy.orm import Session

from app.db.session import get_engine
from app.services.sample_games import add_missing_sample_games


def main() -> None:
    with Session(get_engine()) as database_session, database_session.begin():
        added_games_count = add_missing_sample_games(database_session)
    print(f"Sample games added: {added_games_count}")


if __name__ == "__main__":
    main()
