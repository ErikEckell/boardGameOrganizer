from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.core.enums import GameNameKind, MatchMode
from app.crud.games import add_games, list_primary_names
from app.models.game import Game, GameName


@dataclass(frozen=True, kw_only=True)
class SampleGame:
    name: str
    year_published: int
    players: tuple[int, int]
    playing_minutes: tuple[int, int]
    default_match_mode: MatchMode = MatchMode.COMPETITIVE


# Written by hand, not copied from BoardGameGeek. Their names are the same in English and Spanish.
SAMPLE_GAMES = (
    SampleGame(name="Azul", year_published=2017, players=(2, 4), playing_minutes=(30, 45)),
    SampleGame(name="Carcassonne", year_published=2000, players=(2, 5), playing_minutes=(35, 45)),
    SampleGame(
        name="Decrypto",
        year_published=2018,
        players=(3, 8),
        playing_minutes=(15, 45),
        default_match_mode=MatchMode.TEAM_BASED,
    ),
    SampleGame(
        name="Pandemic",
        year_published=2008,
        players=(2, 4),
        playing_minutes=(45, 45),
        default_match_mode=MatchMode.COOPERATIVE,
    ),
    SampleGame(name="Scythe", year_published=2016, players=(1, 5), playing_minutes=(90, 115)),
    SampleGame(
        name="Sky Team",
        year_published=2023,
        players=(2, 2),
        playing_minutes=(15, 15),
        default_match_mode=MatchMode.COOPERATIVE,
    ),
    SampleGame(name="Splendor", year_published=2014, players=(2, 4), playing_minutes=(30, 30)),
    SampleGame(name="Wingspan", year_published=2019, players=(1, 5), playing_minutes=(40, 70)),
)


def add_missing_sample_games(database_session: Session) -> int:
    """Can run many times: it skips the games that already exist and returns how many it added."""
    existing_names = list_primary_names(database_session)
    missing_games = [
        Game(
            year_published=sample_game.year_published,
            minimum_players=sample_game.players[0],
            maximum_players=sample_game.players[1],
            minimum_playing_minutes=sample_game.playing_minutes[0],
            maximum_playing_minutes=sample_game.playing_minutes[1],
            default_match_mode=sample_game.default_match_mode,
            names=[GameName(name=sample_game.name, kind=GameNameKind.PRIMARY)],
        )
        for sample_game in SAMPLE_GAMES
        if sample_game.name not in existing_names
    ]
    add_games(database_session, missing_games)
    return len(missing_games)
