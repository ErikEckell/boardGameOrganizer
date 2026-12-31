import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError, UNAUTHORIZED_STATUS } from './httpClient';

export const CURRENT_USER_QUERY_KEY = ['current-user'] as const;
/** True after logging out on purpose, which is not the same as a session that ended by itself. */
export const HAS_LOGGED_OUT_QUERY_KEY = ['has-logged-out'] as const;

const FIRST_SERVER_ERROR_STATUS = 500;
const MAXIMUM_RETRIES = 2;

/** Repeating a request only helps when the connection or the server failed. */
function shouldRetry(failureCount: number, error: Error): boolean {
  const isRejectedByApi =
    error instanceof ApiError && error.status > 0 && error.status < FIRST_SERVER_ERROR_STATUS;
  return !isRejectedByApi && failureCount < MAXIMUM_RETRIES;
}

/** When the session ends, every page finds out at once and private pages ask to log in. */
export function createQueryClient(): QueryClient {
  const handleError = (error: Error) => {
    if (error instanceof ApiError && error.status === UNAUTHORIZED_STATUS) {
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, null);
    }
  };
  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: { queries: { retry: shouldRetry } },
  });
  return queryClient;
}
