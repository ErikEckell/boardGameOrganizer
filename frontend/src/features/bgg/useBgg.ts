import { useMutation, useQuery } from '@tanstack/react-query';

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

function getLinkPath(gameId: number): string {
  return `/games/${String(gameId)}/bgg-link`;
}

/** Whether the app can ask BoardGameGeek. It does not change while the app is open. */
export function useIsBggAvailable(): boolean {
  const { data } = useQuery({
    queryKey: ['bggAvailability'],
    queryFn: ({ signal }) => getFromApi<BggAvailability>('/bgg/availability', signal),
    staleTime: Infinity,
  });
  return data?.is_available ?? false;
}

/** Each search is asked once, because BoardGameGeek limits how much it answers. */
export function useBggSearch(name: string) {
  return useQuery({
    queryKey: ['bggSearch', name],
    queryFn: ({ signal }) =>
      getFromApi<BggSearchItem[]>(
        `/bgg/games?${new URLSearchParams({ search: name }).toString()}`,
        signal,
      ),
    staleTime: Infinity,
    retry: false,
  });
}

export function useAddBggGame() {
  const refreshGames = useRefreshGames();
  return useMutation({
    mutationFn: (form: NewBggGameForm) => sendToApi<BggAddition>('POST', '/bgg/games', form),
    // When it asks about similar games, nothing has changed yet.
    onSuccess: ({ game }) => (game === null ? undefined : refreshGames()),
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
  return useMutation({
    mutationFn: ({ gameId, bggId }: { gameId: number; bggId: number }) =>
      sendToApi<GameDetails>('PUT', getLinkPath(gameId), { bgg_id: bggId }),
    onSuccess: useRefreshGames(),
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
