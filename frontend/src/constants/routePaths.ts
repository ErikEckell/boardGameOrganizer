export const ROUTE_PATHS = {
  home: '/',
  games: '/games',
  addGame: '/games/new',
  gameDetails: '/games/:gameId',
  editGame: '/games/:gameId/edit',
  recordMatch: '/matches/new',
  groups: '/groups',
  profile: '/profile',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  /** The backend writes this path in the emails it sends. */
  resetPassword: '/reset-password',
} as const;
