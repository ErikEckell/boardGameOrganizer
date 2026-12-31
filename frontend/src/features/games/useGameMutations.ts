import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import type {
  ConfirmedNameForm,
  GameDetails,
  GameForm,
  GameList,
  GameNameMatches,
  NewGameForm,
} from './gameTypes';
import { gameQueryKeys } from './useGames';

/** Everything that shows games is loaded again, because one change can affect many lists. */
function useRefreshGames() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: gameQueryKeys.all });
}

export function useAddGame() {
  return useMutation({
    mutationFn: (form: NewGameForm) => sendToApi<GameDetails>('POST', '/games', form),
    onSuccess: useRefreshGames(),
  });
}

export function useEditGame(gameId: number) {
  return useMutation({
    mutationFn: (form: GameForm) => sendToApi<GameDetails>('PUT', `/games/${String(gameId)}`, form),
    onSuccess: useRefreshGames(),
  });
}

export function useFindNameMatches() {
  return useMutation({
    mutationFn: (name: string) =>
      getFromApi<GameNameMatches>(
        `/games/name-matches?${new URLSearchParams({ name }).toString()}`,
      ),
  });
}

interface ConfirmedName extends ConfirmedNameForm {
  gameId: number;
}

export function useConfirmGameName() {
  return useMutation({
    mutationFn: ({ gameId, ...form }: ConfirmedName) =>
      sendToApi<GameDetails>('POST', `/games/${String(gameId)}/names`, form),
    onSuccess: useRefreshGames(),
  });
}

interface GameListChange {
  gameId: number;
  gameList: GameList;
  isIncluded: boolean;
}

export function useChangeGameList() {
  return useMutation({
    mutationFn: ({ gameId, gameList, isIncluded }: GameListChange) =>
      sendToApi<undefined>(
        isIncluded ? 'PUT' : 'DELETE',
        `/games/${String(gameId)}/lists/${gameList}`,
      ),
    onSettled: useRefreshGames(),
  });
}
