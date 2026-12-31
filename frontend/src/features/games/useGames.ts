import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getFromApi } from '../../api/httpClient';
import type { GameDetails, GameList, GamePage } from './gameTypes';

const FIRST_PAGE = 1;
const GAMES_QUERY_KEY = ['games'] as const;

export const gameQueryKeys = {
  all: GAMES_QUERY_KEY,
  details: (gameId: number) => [...GAMES_QUERY_KEY, 'details', gameId] as const,
};

interface GameFilters {
  search?: string;
  /** Without a list it shows the catalog everyone shares. */
  gameList?: GameList | undefined;
}

function buildGamesPath({ search, gameList }: GameFilters, page: number): string {
  const parameters = new URLSearchParams({ page: String(page) });
  if (search) {
    parameters.set('search', search);
  }
  if (gameList) {
    parameters.set('list', gameList);
  }
  return `/games?${parameters.toString()}`;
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
