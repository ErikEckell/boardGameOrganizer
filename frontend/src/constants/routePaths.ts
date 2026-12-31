export const ROUTE_PATHS = {
  home: '/',
  games: '/games',
  addGame: '/games/new',
  gameConfirmations: '/games/confirmations',
  gameDetails: '/games/:gameId',
  editGame: '/games/:gameId/edit',
  matches: '/matches',
  recordMatch: '/matches/new',
  matchDetails: '/matches/:matchId',
  editMatch: '/matches/:matchId/edit',
  /** The backend writes this path in the emails it sends. */
  guestInvitation: '/guest-invitation',
  groups: '/groups',
  groupDetails: '/groups/:groupId',
  /** The backend writes this path in the emails it sends. */
  joinGroup: '/join/:code',
  rankings: '/rankings',
  statistics: '/statistics',
  suggestions: '/what-to-play',
  profile: '/profile',
  login: '/login',
  register: '/register',
  forgotPassword: '/forgot-password',
  /** The backend writes this path in the emails it sends. */
  resetPassword: '/reset-password',
} as const;
