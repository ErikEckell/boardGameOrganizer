import { ROUTE_PATHS } from '../../constants/routePaths';
import type { GameList } from './gameTypes';

export const GAME_LIST_PARAMETER = 'list';

/** Each list has the same name everywhere, so people know where a game went. */
export const GAME_LIST_LABELS: Record<GameList, string> = {
  collection: 'Mis juegos',
  wishlist: 'Deseos',
  favorites: 'Favoritos',
};

/** Lists where a new game can be saved. A favorite is chosen later, from the game itself. */
export type TargetList = Exclude<GameList, 'favorites'>;

export const TARGET_LISTS: readonly { value: TargetList; label: string }[] = [
  { value: 'collection', label: 'Lo tengo' },
  { value: 'wishlist', label: 'Lo quiero' },
];

export function getGameListPath(gameList: GameList): string {
  return `${ROUTE_PATHS.games}?${new URLSearchParams({ [GAME_LIST_PARAMETER]: gameList }).toString()}`;
}
