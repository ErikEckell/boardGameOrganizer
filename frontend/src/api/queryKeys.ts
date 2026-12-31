/** First part of every query key, so any change can refresh all the data that depends on it. */
export const QUERY_KEY_ROOTS = {
  bggConfirmations: 'bggConfirmations',
  games: 'games',
  groups: 'groups',
  matches: 'matches',
  reviews: 'reviews',
  statistics: 'statistics',
} as const;
