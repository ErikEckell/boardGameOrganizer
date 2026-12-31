import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { GameDetails } from '../games/gameTypes';
import { useRefreshGames } from '../games/useGameMutations';
import type {
  BggAddition,
  BggAvailability,
  BggConfirmations,
  BggSearchItem,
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

/** Each search is asked once, because BoardGameGeek limits how much it answers. */
export function useBggSearch(name: string, isEnabled = true) {
  return useQuery({
    queryKey: [SEARCH_QUERY_KEY, name],
    queryFn: ({ signal }) =>
      getFromApi<BggSearchItem[]>(
        `/bgg/games?${new URLSearchParams({ search: name }).toString()}`,
        signal,
      ),
    staleTime: Infinity,
    retry: false,
    enabled: isEnabled,
  });
}

/** Saved searches learn that the game is in the catalog, without asking BoardGameGeek again. */
function useMarkAsKnownGame() {
  const queryClient = useQueryClient();
  return (bggId: number, gameId: number) => {
    queryClient.setQueriesData<BggSearchItem[]>({ queryKey: [SEARCH_QUERY_KEY] }, (items) =>
      items?.map((item) => (item.bgg_id === bggId ? { ...item, game_id: gameId } : item)),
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
