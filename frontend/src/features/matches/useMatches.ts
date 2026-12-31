import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type {
  AvailablePlayer,
  GuestInvitationPreview,
  MatchPage,
  MatchSummary,
} from './matchTypes';

const FIRST_PAGE = 1;
const MATCHES_QUERY_KEY = [QUERY_KEY_ROOTS.matches] as const;

export const matchQueryKeys = {
  all: MATCHES_QUERY_KEY,
  lists: [...MATCHES_QUERY_KEY, 'list'] as const,
  details: (matchId: number) => [...MATCHES_QUERY_KEY, 'details', matchId] as const,
  players: [...MATCHES_QUERY_KEY, 'players'] as const,
};

export interface MatchFilters {
  gameId?: number;
  groupId?: number;
}

export function useMatches({ gameId, groupId }: MatchFilters = {}) {
  return useInfiniteQuery({
    queryKey: [...matchQueryKeys.lists, { gameId, groupId }],
    queryFn: ({ signal, pageParam }) => {
      const parameters = new URLSearchParams({ page: String(pageParam) });
      if (gameId !== undefined) {
        parameters.set('game_id', String(gameId));
      }
      if (groupId !== undefined) {
        parameters.set('group_id', String(groupId));
      }
      return getFromApi<MatchPage>(`/matches?${parameters.toString()}`, signal);
    },
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage, _pages, lastPageNumber) =>
      lastPage.has_more ? lastPageNumber + 1 : undefined,
    select: ({ pages }) => pages.flatMap(({ matches }) => matches),
  });
}

export function useMatch(matchId: number) {
  return useQuery({
    queryKey: matchQueryKeys.details(matchId),
    queryFn: ({ signal }) => getFromApi<MatchSummary>(`/matches/${String(matchId)}`, signal),
  });
}

/** The person themselves comes first, and then who they played with most recently. */
export function useAvailablePlayers(groupId: number | null) {
  return useQuery({
    queryKey: [...matchQueryKeys.players, groupId],
    queryFn: ({ signal }) => {
      const query = groupId === null ? '' : `?group_id=${String(groupId)}`;
      return getFromApi<AvailablePlayer[]>(`/match-options/players${query}`, signal);
    },
  });
}

export function useGuestInvitation(token: string) {
  return useQuery({
    queryKey: ['guest-invitation', token],
    queryFn: () =>
      sendToApi<GuestInvitationPreview>('POST', '/guest-invitations/preview', { token }),
  });
}
