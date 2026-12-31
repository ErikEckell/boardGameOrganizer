import { generatePath } from 'react-router';

import { ROUTE_PATHS } from '../../constants/routePaths';

export function getGamePath(gameId: number): string {
  return generatePath(ROUTE_PATHS.gameDetails, { gameId: String(gameId) });
}

export function getEditGamePath(gameId: number): string {
  return generatePath(ROUTE_PATHS.editGame, { gameId: String(gameId) });
}
