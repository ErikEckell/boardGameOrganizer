"""Joins a repeated game with the one that stays.

Shows both: python -m app.commands.merge_games REPEATED_ID KEPT_ID
Joins them: python -m app.commands.merge_games REPEATED_ID KEPT_ID --confirm
"""

import argparse

from sqlalchemy.orm import Session

from app.crud.games import find_primary_name
from app.db.session import get_engine
from app.services.game_merging import merge_games
from app.services.games import get_existing_game


def main(arguments: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("repeated_id", type=int)
    parser.add_argument("kept_id", type=int)
    parser.add_argument("--confirm", action="store_true")
    options = parser.parse_args(arguments)
    with Session(get_engine()) as database_session:
        repeated_name, kept_name = (
            find_primary_name(
                database_session, get_existing_game(database_session, game_id).id
            ).name
            for game_id in (options.repeated_id, options.kept_id)
        )
        print(f'"{repeated_name}" ({options.repeated_id}) -> "{kept_name}" ({options.kept_id})')
        if not options.confirm:
            print("Nothing changed. Add --confirm to join them. It cannot be undone.")
            return
        merge_games(database_session, options.repeated_id, options.kept_id)
        database_session.commit()
        print("Joined.")


if __name__ == "__main__":
    main()
