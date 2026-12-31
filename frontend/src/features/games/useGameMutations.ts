import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type {
  ConfirmedNameForm,
  GameDetails,
  GameForm,
  GameList,
  GameNameMatches,
  NewGameForm,
} from './gameTypes';

/** Names and lists of games also appear in matches, rankings, statistics and questions. */
const DATA_WITH_GAMES = [
  QUERY_KEY_ROOTS.games,
  QUERY_KEY_ROOTS.matches,
  QUERY_KEY_ROOTS.reviews,
  QUERY_KEY_ROOTS.statistics,
  QUERY_KEY_ROOTS.bggConfirmations,
];

/** Only what is on screen loads again now. The rest waits until someone opens it. */
export function useRefreshGames() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(DATA_WITH_GAMES.map((root) => queryClient.invalidateQueries({ queryKey: [root] })));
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
