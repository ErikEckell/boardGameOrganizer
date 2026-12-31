import type { PersonalStatistics } from '../features/statistics/statisticsTypes';

/** Someone who has not played yet. */
export function buildStatistics(changes: Partial<PersonalStatistics> = {}): PersonalStatistics {
  const noResults = { match_count: 0, win_count: 0, win_percentage: null };
  return {
    match_count: 0,
    distinct_game_count: 0,
    minutes_played: 0,
    competitive: noResults,
    cooperative: noResults,
    current_win_streak: 0,
    best_win_streak: 0,
    busiest_month: null,
    most_played_games: [],
    frequent_companions: [],
    unplayed_games: [],
    years: [],
    ...changes,
  };
}
