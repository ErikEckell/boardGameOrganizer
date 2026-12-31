import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { getFromApi, sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { GameReviews, RankedGame, ReviewForm } from './reviewTypes';

const FIRST_PAGE = 1;
const REVIEWS_QUERY_KEY = [QUERY_KEY_ROOTS.reviews] as const;

export const PERSONAL_RANKING = 'personal';
export const GLOBAL_RANKING = 'global';
/** A number is the ranking of that group. */
export type RankingScope = typeof PERSONAL_RANKING | typeof GLOBAL_RANKING | number;

/** The general data comes with every page, and the first one has the most recent. */
function joinPages({ pages }: InfiniteData<GameReviews>): GameReviews | undefined {
  const [firstPage] = pages;
  return firstPage && { ...firstPage, reviews: pages.flatMap(({ reviews }) => reviews) };
}

export function useGameReviews(gameId: number) {
  return useInfiniteQuery({
    queryKey: [...REVIEWS_QUERY_KEY, 'game', gameId],
    queryFn: ({ signal, pageParam }) =>
      getFromApi<GameReviews>(`/games/${String(gameId)}/reviews?page=${String(pageParam)}`, signal),
    initialPageParam: FIRST_PAGE,
    getNextPageParam: (lastPage, _pages, lastPageNumber) =>
      lastPage.has_more ? lastPageNumber + 1 : undefined,
    select: joinPages,
  });
}

function useRefreshReviews() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: REVIEWS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.statistics] }),
    ]);
}

export function useSaveReview(gameId: number) {
  return useMutation({
    mutationFn: (form: ReviewForm) =>
      sendToApi<undefined>('PUT', `/games/${String(gameId)}/review`, form),
    onSuccess: useRefreshReviews(),
  });
}

export function useDeleteReview(gameId: number) {
  return useMutation({
    mutationFn: () => sendToApi<undefined>('DELETE', `/games/${String(gameId)}/review`),
    onSuccess: useRefreshReviews(),
  });
}

export function useRanking(scope: RankingScope) {
  return useQuery({
    queryKey: [...REVIEWS_QUERY_KEY, 'ranking', scope],
    queryFn: ({ signal }) =>
      getFromApi<RankedGame[]>(
        typeof scope === 'number' ? `/rankings/groups/${String(scope)}` : `/rankings/${scope}`,
        signal,
      ),
  });
}
