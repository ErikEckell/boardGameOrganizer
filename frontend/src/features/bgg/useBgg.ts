import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import { usePageNumber } from '../../hooks/usePageNumber';
import type { GameDetails } from '../games/gameTypes';
import { useRefreshGames } from '../games/useGameMutations';
import type {
  BggAddition,
  BggAvailability,
  BggConfirmations,
  BggSearchPage,
  NewBggGameForm,
} from './bggTypes';

const SEARCH_QUERY_KEY = 'bggSearch';

function getLinkPath(gameId: number): string {
  return `/games/${String(gameId)}/bgg-link`;
}

/**
 * Whether the app can ask BoardGameGeek. It does not change while the app is open.
 * Undefined until it is known.
 */
export function useIsBggAvailable(): boolean | undefined {
  const { data, isError } = useQuery({
    queryKey: ['bggAvailability'],
    queryFn: ({ signal }) => getFromApi<BggAvailability>('/bgg/availability', signal),
    staleTime: Infinity,
  });
  return isError ? false : data?.is_available;
}

/** Each page of a search is asked once, because BoardGameGeek limits how much it answers. */
export function useBggSearch(name: string, isEnabled = true) {
  const [page, openPage] = usePageNumber(name);
  const query = useQuery({
    queryKey: [SEARCH_QUERY_KEY, name, page] as const,
    queryFn: ({ signal }) =>
      getFromApi<BggSearchPage>(
        `/bgg/games?${new URLSearchParams({ search: name, page: String(page) }).toString()}`,
        signal,
      ),
    staleTime: Infinity,
    retry: false,
    enabled: isEnabled,
    // While another page loads, it is still known how many there are.
    placeholderData: (previousPage, previousQuery) =>
      previousQuery?.queryKey[1] === name ? previousPage : undefined,
  });
  return { query, page, openPage };
}

export type BggSearch = ReturnType<typeof useBggSearch>;

/** Saved searches learn that the game is in the catalog, without asking BoardGameGeek again. */
function useMarkAsKnownGame() {
  const queryClient = useQueryClient();
  return (bggId: number, gameId: number) => {
    queryClient.setQueriesData<BggSearchPage>(
      { queryKey: [SEARCH_QUERY_KEY] },
      (page) =>
        page && {
          ...page,
          games: page.games.map((game) =>
            game.bgg_id === bggId ? { ...game, game_id: gameId } : game,
          ),
        },
    );
  };
}

export function useAddBggGame() {
  const refreshGames = useRefreshGames();
  const markAsKnownGame = useMarkAsKnownGame();
  return useMutation({
    mutationFn: (form: NewBggGameForm) => sendToApi<BggAddition>('POST', '/bgg/games', form),
    // When it asks about similar games, nothing has changed yet.
    onSuccess: ({ game }, { bgg_id: bggId }) => {
      if (game === null) {
        return undefined;
      }
      markAsKnownGame(bggId, game.id);
      return refreshGames();
    },
  });
}

export function useBggConfirmations() {
  return useQuery({
    queryKey: [QUERY_KEY_ROOTS.bggConfirmations],
    queryFn: ({ signal }) => getFromApi<BggConfirmations>('/bgg/confirmations', signal),
  });
}

/** The answer can be another game, when that one already existed and both became one. */
export function useLinkGame() {
  const refreshGames = useRefreshGames();
  const markAsKnownGame = useMarkAsKnownGame();
  return useMutation({
    mutationFn: ({ gameId, bggId }: { gameId: number; bggId: number }) =>
      sendToApi<GameDetails>('PUT', getLinkPath(gameId), { bgg_id: bggId }),
    onSuccess: ({ id }, { bggId }) => {
      markAsKnownGame(bggId, id);
      return refreshGames();
    },
  });
}

export function useUndoLink() {
  return useMutation({
    mutationFn: (gameId: number) => sendToApi<GameDetails>('DELETE', getLinkPath(gameId)),
    onSuccess: useRefreshGames(),
  });
}

export function useAcceptLink() {
  return useMutation({
    mutationFn: (gameId: number) =>
      sendToApi<undefined>('POST', `${getLinkPath(gameId)}/acceptance`),
    onSuccess: useRefreshGames(),
  });
}

export function useDismissCandidates() {
  return useMutation({
    mutationFn: (gameId: number) =>
      sendToApi<undefined>('POST', `${getLinkPath(gameId)}/dismissal`),
    onSuccess: useRefreshGames(),
  });
}
