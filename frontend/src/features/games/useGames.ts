import { useQuery } from '@tanstack/react-query';

import { getFromApi } from '../../api/httpClient';
import type { components } from '../../api/schema';

export type GameSummary = components['schemas']['GameSummary'];

export function useGames() {
  return useQuery({
    queryKey: ['games'],
    queryFn: ({ signal }) => getFromApi<GameSummary[]>('/games', signal),
  });
}
