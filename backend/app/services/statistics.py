from collections import Counter
from collections.abc import Iterable, Sequence

from sqlalchemy.orm import Session

from app.core.achievements import ACHIEVEMENTS, AchievementMetric
from app.core.enums import MatchMode
from app.crud.reviews import count_reviews_by_user
from app.crud.statistics import (
    CompanionRow,
    GroupResultRow,
    PlayedMatchRow,
    UnplayedGameRow,
    count_collection_games,
    list_companion_rows,
    list_group_result_rows,
    list_played_match_rows,
    list_unplayed_game_rows,
)
from app.models.user import User
from app.schemas.game import GameReference
from app.schemas.match import NamedItem
from app.schemas.statistics import (
    AchievementProgress,
    Companion,
    GroupPlayer,
    GroupStatistics,
    PersonalStatistics,
    PlayedGame,
    ResultCount,
)
from app.services.groups import get_group_row

LONGEST_LIST = 5
MINUTES_PER_HOUR = 60


def count_results(results: Iterable[bool]) -> ResultCount:
    results = list(results)
    win_count = sum(results)
    return ResultCount(
        match_count=len(results),
        win_count=win_count,
        win_percentage=round(100 * win_count / len(results)) if results else None,
    )


def measure_win_streaks(results: Iterable[bool]) -> tuple[int, int]:
    """The streak that is still alive and the longest one, from the oldest result to the last."""
    current_streak = best_streak = 0
    for is_win in results:
        current_streak = current_streak + 1 if is_win else 0
        best_streak = max(best_streak, current_streak)
    return current_streak, best_streak


def rank_played_games(rows: Sequence[PlayedMatchRow]) -> list[PlayedGame]:
    """Most played first and, with the same number of matches, in alphabetical order."""
    rows_by_game: dict[int, list[PlayedMatchRow]] = {}
    for row in rows:
        rows_by_game.setdefault(row.game_id, []).append(row)
    games = [
        PlayedGame(
            game=GameReference(
                id=game_id,
                name=game_rows[0].game_name,
                thumbnail_url=game_rows[0].thumbnail_url,
            ),
            match_count=len(game_rows),
            win_count=sum(row.is_winner for row in game_rows),
            best_score=max(
                (float(row.score) for row in game_rows if row.score is not None), default=None
            ),
        )
        for game_id, game_rows in rows_by_game.items()
    ]
    return sorted(games, key=lambda played: (-played.match_count, played.game.name.lower()))


def find_busiest_month(rows: Sequence[PlayedMatchRow]) -> int | None:
    """With a tie, the first month of the year."""
    matches_by_month = Counter(row.played_on.month for row in rows)
    return min(matches_by_month, key=lambda month: (-matches_by_month[month], month), default=None)


def calculate_personal_statistics(
    all_rows: Sequence[PlayedMatchRow],
    year: int | None,
    companions: Sequence[CompanionRow],
    unplayed_games: Sequence[UnplayedGameRow],
) -> PersonalStatistics:
    """The rows go from the oldest to the most recent. Years are listed from all of them."""
    rows = filter_by_year(all_rows, year)
    results_against_others = [
        row.is_winner for row in rows if row.mode is not MatchMode.COOPERATIVE
    ]
    played_games = rank_played_games(rows)
    current_streak, best_streak = measure_win_streaks(results_against_others)
    return PersonalStatistics(
        match_count=len(rows),
        distinct_game_count=len(played_games),
        minutes_played=sum(row.duration_minutes or 0 for row in rows),
        competitive=count_results(results_against_others),
        cooperative=count_results(
            row.is_winner for row in rows if row.mode is MatchMode.COOPERATIVE
        ),
        current_win_streak=current_streak,
        best_win_streak=best_streak,
        busiest_month=None if year is None else find_busiest_month(rows),
        most_played_games=played_games[:LONGEST_LIST],
        frequent_companions=[
            Companion(name=row.name, match_count=row.match_count) for row in companions
        ],
        unplayed_games=[
            GameReference(id=row.game_id, name=row.name, thumbnail_url=row.thumbnail_url)
            for row in unplayed_games
        ],
        years=sorted({row.played_on.year for row in all_rows}, reverse=True),
    )


def filter_by_year(rows: Sequence[PlayedMatchRow], year: int | None) -> list[PlayedMatchRow]:
    return [row for row in rows if year is None or row.played_on.year == year]


def get_personal_statistics(
    database_session: Session,
    user: User,
    *,
    group_id: int | None,
    game_id: int | None,
    year: int | None,
) -> PersonalStatistics:
    if group_id is not None:
        get_group_row(database_session, user, group_id)
    rows = list_played_match_rows(database_session, user.player_id, group_id, game_id)
    match_ids = [row.match_id for row in filter_by_year(rows, year)]
    is_general = group_id is None and game_id is None and year is None
    return calculate_personal_statistics(
        rows,
        year,
        list_companion_rows(database_session, user.player_id, match_ids, LONGEST_LIST),
        list_unplayed_game_rows(database_session, user.id, user.player_id) if is_general else [],
    )


def calculate_group_statistics(rows: Sequence[GroupResultRow]) -> GroupStatistics:
    """There is one row per player, so what belongs to the match is counted once."""
    matches = {row.match_id: row for row in rows}
    match_count_by_game = Counter(row.game_id for row in matches.values())
    game_names = {row.game_id: row.game_name for row in matches.values()}
    results_by_player: dict[int, list[bool]] = {}
    player_names: dict[int, str] = {}
    for row in rows:
        if row.mode is not MatchMode.COOPERATIVE:
            player_names[row.player_id] = row.player_name
            results_by_player.setdefault(row.player_id, []).append(row.is_winner)
    players = [
        GroupPlayer(name=player_names[player_id], **count_results(results).model_dump())
        for player_id, results in results_by_player.items()
    ]
    return GroupStatistics(
        match_count=len(matches),
        minutes_played=sum(row.duration_minutes or 0 for row in matches.values()),
        most_played_games=[
            NamedItem(id=game_id, name=game_names[game_id])
            for game_id in sorted(
                match_count_by_game,
                key=lambda game_id: (-match_count_by_game[game_id], game_names[game_id].lower()),
            )[:LONGEST_LIST]
        ],
        players=sorted(
            players,
            key=lambda player: (
                -player.win_count,
                -(player.win_percentage or 0),
                player.name.lower(),
            ),
        ),
    )


def get_group_statistics(database_session: Session, user: User, group_id: int) -> GroupStatistics:
    get_group_row(database_session, user, group_id)
    return calculate_group_statistics(list_group_result_rows(database_session, group_id))


def list_achievements(database_session: Session, user: User) -> list[AchievementProgress]:
    rows = list_played_match_rows(database_session, user.player_id, None, None)
    statistics = calculate_personal_statistics(rows, None, [], [])
    progress_by_metric = {
        AchievementMetric.MATCHES: statistics.match_count,
        AchievementMetric.DISTINCT_GAMES: statistics.distinct_game_count,
        AchievementMetric.COMPETITIVE_WINS: statistics.competitive.win_count,
        AchievementMetric.COOPERATIVE_WINS: statistics.cooperative.win_count,
        AchievementMetric.BEST_WIN_STREAK: statistics.best_win_streak,
        AchievementMetric.HOURS_PLAYED: statistics.minutes_played // MINUTES_PER_HOUR,
        AchievementMetric.COLLECTION_GAMES: count_collection_games(database_session, user.id),
        AchievementMetric.REVIEWS: count_reviews_by_user(database_session, user.id),
    }
    return [
        AchievementProgress(
            code=achievement.code,
            name=achievement.name,
            description=achievement.description,
            goal=achievement.goal,
            progress=min(progress_by_metric[achievement.metric], achievement.goal),
            is_unlocked=progress_by_metric[achievement.metric] >= achievement.goal,
        )
        for achievement in ACHIEVEMENTS
    ]
