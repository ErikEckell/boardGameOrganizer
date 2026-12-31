import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { AvailablePlayer, MatchForm, MatchSummary } from './matchTypes';
import { matchQueryKeys } from './useMatches';

/** Without a match it records a new one. */
export function useSaveMatch(matchId: number | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: MatchForm) =>
      matchId === null
        ? sendToApi<MatchSummary>('POST', '/matches', form)
        : sendToApi<MatchSummary>('PUT', `/matches/${String(matchId)}`, form),
    onSuccess: (match) => {
      queryClient.setQueryData(matchQueryKeys.details(match.id), match);
      void queryClient.invalidateQueries({ queryKey: matchQueryKeys.lists });
      void queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.statistics] });
      void queryClient.invalidateQueries({ queryKey: matchQueryKeys.players });
    },
  });
}

export function useDeleteMatch(matchId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sendToApi<undefined>('DELETE', `/matches/${String(matchId)}`),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: matchQueryKeys.details(matchId) });
      void queryClient.invalidateQueries({ queryKey: matchQueryKeys.lists });
      void queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.statistics] });
    },
  });
}

export function useAddGuest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => sendToApi<AvailablePlayer>('POST', '/guests', { name }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: matchQueryKeys.players });
    },
  });
}

export function useInviteGuest(playerId: number) {
  return useMutation({
    mutationFn: (email: string) =>
      sendToApi<undefined>('POST', `/guests/${String(playerId)}/email-invitations`, { email }),
  });
}

export function useAcceptGuestInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (token: string) =>
      sendToApi<undefined>('POST', '/guest-invitations/accept', { token }),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: matchQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.statistics] }),
      ]),
  });
}
