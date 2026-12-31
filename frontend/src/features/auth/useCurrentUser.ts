import { useQuery } from '@tanstack/react-query';

import { ApiError, getFromApi, UNAUTHORIZED_STATUS } from '../../api/httpClient';
import { CURRENT_USER_QUERY_KEY } from '../../api/queryClient';
import type { components } from '../../api/schema';

const FIVE_MINUTES = 5 * 60 * 1000;

export type CurrentUser = components['schemas']['CurrentUser'];

/** The data is null when nobody has logged in, which is not an error. */
export function useCurrentUser() {
  return useQuery({
    queryKey: CURRENT_USER_QUERY_KEY,
    // Any answer that needs a session already tells when it ends.
    staleTime: FIVE_MINUTES,
    queryFn: async ({ signal }) => {
      try {
        return await getFromApi<CurrentUser>('/auth/me', signal);
      } catch (error) {
        if (error instanceof ApiError && error.status === UNAUTHORIZED_STATUS) {
          return null;
        }
        throw error;
      }
    },
  });
}
