import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendToApi } from '../../api/httpClient';
import { CURRENT_USER_QUERY_KEY, HAS_LOGGED_OUT_QUERY_KEY } from '../../api/queryClient';
import type { components } from '../../api/schema';
import type { CurrentUser } from './useCurrentUser';

type Schemas = components['schemas'];

/** Nothing loaded for the previous person may stay on screen. */
function useSessionChange() {
  const queryClient = useQueryClient();
  return (user: CurrentUser | null) => {
    queryClient.removeQueries({
      predicate: ({ queryKey }) => queryKey[0] !== CURRENT_USER_QUERY_KEY[0],
    });
    queryClient.setQueryData(HAS_LOGGED_OUT_QUERY_KEY, user === null);
    queryClient.setQueryData(CURRENT_USER_QUERY_KEY, user);
  };
}

export function useRegister() {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: (form: Schemas['RegistrationForm']) =>
      sendToApi<CurrentUser>('POST', '/auth/register', form),
    onSuccess: changeSession,
  });
}

export function useLogin() {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: (form: Schemas['LoginForm']) => sendToApi<CurrentUser>('POST', '/auth/login', form),
    onSuccess: changeSession,
  });
}

export function useLogout() {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: () => sendToApi<undefined>('POST', '/auth/logout'),
    onSuccess: () => {
      changeSession(null);
    },
  });
}

export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (form: Schemas['ProfileForm']) => sendToApi<CurrentUser>('PATCH', '/auth/me', form),
    // Other lists can show the old username.
    onSuccess: (user) => {
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, user);
      return queryClient.invalidateQueries({
        predicate: ({ queryKey }) => queryKey[0] !== CURRENT_USER_QUERY_KEY[0],
      });
    },
  });
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (form: Schemas['EmailForm']) =>
      sendToApi<null>('POST', '/auth/password-reset-requests', form),
  });
}

export function useResetPassword() {
  const changeSession = useSessionChange();
  return useMutation({
    mutationFn: (form: Schemas['PasswordResetForm']) =>
      sendToApi<CurrentUser>('POST', '/auth/password-resets', form),
    onSuccess: changeSession,
  });
}
