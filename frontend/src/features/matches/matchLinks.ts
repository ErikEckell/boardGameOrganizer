import { generatePath } from 'react-router';

import { ROUTE_PATHS } from '../../constants/routePaths';

export const MATCH_GAME_PARAMETER = 'game';
export const MATCH_GROUP_PARAMETER = 'group';

export function getMatchPath(matchId: number): string {
  return generatePath(ROUTE_PATHS.matchDetails, { matchId: String(matchId) });
}

export function getEditMatchPath(matchId: number): string {
  return generatePath(ROUTE_PATHS.editMatch, { matchId: String(matchId) });
}

export function getRecordGameMatchPath(gameId: number): string {
  return `${ROUTE_PATHS.recordMatch}?${MATCH_GAME_PARAMETER}=${String(gameId)}`;
}

export function getRecordGroupMatchPath(groupId: number): string {
  return `${ROUTE_PATHS.recordMatch}?${MATCH_GROUP_PARAMETER}=${String(groupId)}`;
}
