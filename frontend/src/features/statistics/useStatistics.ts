import { useQuery } from '@tanstack/react-query';

import { getFromApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { AchievementProgress, GroupStatistics, PersonalStatistics } from './statisticsTypes';

/** Everything here is calculated from matches, lists and reviews, so they all refresh it. */
const STATISTICS_QUERY_KEY = [QUERY_KEY_ROOTS.statistics] as const;

interface StatisticsFilters {
  gameId?: number;
  year?: number | null;
}

export function usePersonalStatistics({ gameId, year = null }: StatisticsFilters = {}) {
  return useQuery({
    queryKey: [...STATISTICS_QUERY_KEY, 'personal', { gameId, year }] as const,
    queryFn: ({ signal }) => {
      const parameters = new URLSearchParams();
      if (gameId !== undefined) {
        parameters.set('game_id', String(gameId));
      }
      if (year !== null) {
        parameters.set('year', String(year));
      }
      return getFromApi<PersonalStatistics>(`/statistics?${parameters.toString()}`, signal);
    },
    // Changing the year keeps the screen in place, but one game never shows the data of another.
    placeholderData: (previousStatistics, previousQuery) =>
      previousQuery?.queryKey[2].gameId === gameId ? previousStatistics : undefined,
  });
}

export function useGroupStatistics(groupId: number) {
  return useQuery({
    queryKey: [...STATISTICS_QUERY_KEY, 'group', groupId],
    queryFn: ({ signal }) =>
      getFromApi<GroupStatistics>(`/groups/${String(groupId)}/statistics`, signal),
  });
}

export function useAchievements() {
  return useQuery({
    queryKey: [...STATISTICS_QUERY_KEY, 'achievements'],
    queryFn: ({ signal }) => getFromApi<AchievementProgress[]>('/achievements', signal),
  });
}
