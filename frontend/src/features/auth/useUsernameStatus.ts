import { useQuery } from '@tanstack/react-query';

import { ApiError, getFromApi } from '../../api/httpClient';
import type { components } from '../../api/schema';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';

type UsernameAvailability = components['schemas']['UsernameAvailability'];

interface UsernameStatus {
  errorMessage?: string;
  helperText: string;
}

const USERNAME_HELP = 'Es lo que verán los demás. Tu correo no se muestra.';

/** Tells whether a username is free while the person types. The API has the last word. */
export function useUsernameStatus(username: string, currentUsername = ''): UsernameStatus {
  const settledUsername = useDebouncedValue(username.trim());
  const isWorthChecking =
    settledUsername !== '' && settledUsername.toLowerCase() !== currentUsername.toLowerCase();
  const { data, error } = useQuery({
    queryKey: ['username-availability', settledUsername],
    queryFn: ({ signal }) =>
      getFromApi<UsernameAvailability>(
        `/auth/username-availability?${new URLSearchParams({ username: settledUsername }).toString()}`,
        signal,
      ),
    enabled: isWorthChecking,
  });

  if (!isWorthChecking || settledUsername !== username.trim()) {
    return { helperText: USERNAME_HELP };
  }
  const invalidUsernameMessage = error instanceof ApiError ? error.fieldErrors.username : undefined;
  if (invalidUsernameMessage !== undefined) {
    return { helperText: USERNAME_HELP, errorMessage: invalidUsernameMessage };
  }
  if (data?.is_available === false) {
    return { helperText: USERNAME_HELP, errorMessage: 'Ese nombre de usuario ya está en uso.' };
  }
  return { helperText: data?.is_available ? 'Está disponible.' : USERNAME_HELP };
}
