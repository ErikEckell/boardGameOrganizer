import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { getFromApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { GameDifficulty, MatchMode } from '../games/gameTypes';
import type {
  GroupDetails,
  GroupGame,
  GroupGamePage,
  GroupInvitePreview,
  GroupSummary,
  SharedGameList,
} from './groupTypes';

const FIRST_PAGE = 1;

export const GROUPS_QUERY_KEY = [QUERY_KEY_ROOTS.groups] as const;

export function useGroups() {
  return useQuery({
    queryKey: [...GROUPS_QUERY_KEY, 'list'],
    queryFn: ({ signal }) => getFromApi<GroupSummary[]>('/groups', signal),
  });
}

export function useGroup(groupId: number) {
  return useQuery({
    queryKey: [...GROUPS_QUERY_KEY, 'details', groupId],
    queryFn: ({ signal }) => getFromApi<GroupDetails>(`/groups/${String(groupId)}`, signal),
  });
}

export function useGroupGames(groupId: number, gameList: SharedGameList, search: string) {
  return useInfiniteQuery({
    // Under "games", so it is loaded again when someone changes their lists.
    queryKey: [QUERY_KEY_ROOTS.games, 'group', groupId, gameList, search],
    queryFn: ({ signal, pageParam }) => {
      const parameters = new URLSearchParams({ list: gameList, page: String(pageParam) });
      if (search) {
        parameters.set('search', search);
      }
      return getFromApi<GroupGamePage>(
        `/groups/${String(groupId)}/games?${parameters.toString()}`,
        signal,
      );
    },
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage, _pages, lastPageNumber) =>
      lastPage.has_more ? lastPageNumber + 1 : undefined,
    select: ({ pages }) => pages.flatMap(({ games }) => games),
  });
}

export function useGroupInvite(code: string) {
  return useQuery({
    queryKey: [...GROUPS_QUERY_KEY, 'invite', code],
    queryFn: ({ signal }) =>
      getFromApi<GroupInvitePreview>(`/group-invites/${encodeURIComponent(code)}`, signal),
  });
}

export interface SuggestionFilters {
  groupId: number | null;
  players: number | null;
  minutes: number | null;
  mode: MatchMode | null;
  difficulty: GameDifficulty | null;
}

export function useGameSuggestions(filters: SuggestionFilters) {
  return useQuery({
    queryKey: [QUERY_KEY_ROOTS.games, 'suggestions', filters],
    queryFn: ({ signal }) => {
      const parameters = new URLSearchParams();
      const values = {
        group_id: filters.groupId,
        players: filters.players,
        minutes: filters.minutes,
        mode: filters.mode,
        difficulty: filters.difficulty,
      };
      for (const [name, value] of Object.entries(values)) {
        if (value !== null) {
          parameters.set(name, String(value));
        }
      }
      return getFromApi<GroupGame[]>(`/game-suggestions?${parameters.toString()}`, signal);
    },
  });
}
