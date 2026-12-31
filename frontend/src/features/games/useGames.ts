import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getFromApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { GameDetails, GameList, GamePage } from './gameTypes';

const FIRST_PAGE = 1;
const GAMES_QUERY_KEY = [QUERY_KEY_ROOTS.games] as const;

export const gameQueryKeys = {
  all: GAMES_QUERY_KEY,
  details: (gameId: number) => [...GAMES_QUERY_KEY, 'details', gameId] as const,
};

interface GameFilters {
  search?: string;
  /** Without a list it shows the catalog everyone shares. */
  gameList?: GameList | undefined;
  /** Games that can be played in this group, or in any of theirs when it is null. */
  playableInGroupId?: number | null | undefined;
}

function buildGamesPath(
  { search, gameList, playableInGroupId }: GameFilters,
  page: number,
): string {
  const parameters = new URLSearchParams({ page: String(page) });
  if (search) {
    parameters.set('search', search);
  }
  if (gameList) {
    parameters.set('list', gameList);
  }
  if (playableInGroupId === undefined) {
    return `/games?${parameters.toString()}`;
  }
  // The best results fit in one page, so this list has no more.
  parameters.delete('page');
  if (playableInGroupId !== null) {
    parameters.set('group_id', String(playableInGroupId));
  }
  return `/match-options/games?${parameters.toString()}`;
}

/** While a new search loads, the previous results of the same list stay on screen. */
export function useGames(filters: GameFilters = {}, isEnabled = true) {
  return useInfiniteQuery({
    queryKey: [...GAMES_QUERY_KEY, 'list', filters] as const,
    queryFn: ({ signal, pageParam }) =>
      getFromApi<GamePage>(buildGamesPath(filters, pageParam), signal),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage, _pages, lastPageNumber) =>
      lastPage.has_more ? lastPageNumber + 1 : undefined,
    select: ({ pages }) => pages.flatMap(({ games }) => games),
    placeholderData: (previousPages, previousQuery) =>
      previousQuery?.queryKey[2].gameList === filters.gameList ? previousPages : undefined,
    enabled: isEnabled,
  });
}

export function useGame(gameId: number) {
  return useQuery({
    queryKey: gameQueryKeys.details(gameId),
    queryFn: ({ signal }) => getFromApi<GameDetails>(`/games/${String(gameId)}`, signal),
  });
}
