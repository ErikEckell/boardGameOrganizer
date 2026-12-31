import { useMutation, useQueryClient } from '@tanstack/react-query';

import { sendToApi } from '../../api/httpClient';
import { QUERY_KEY_ROOTS } from '../../api/queryKeys';
import type { GroupDetails, GroupInvite } from './groupTypes';
import { GROUPS_QUERY_KEY } from './useGroups';

function useRefreshGroups() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.games] }),
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.matches] }),
      queryClient.invalidateQueries({ queryKey: [QUERY_KEY_ROOTS.reviews] }),
    ]);
}

export function useCreateGroup() {
  return useMutation({
    mutationFn: (name: string) => sendToApi<GroupDetails>('POST', '/groups', { name }),
    onSuccess: useRefreshGroups(),
  });
}

export function useRenameGroup(groupId: number) {
  return useMutation({
    mutationFn: (name: string) =>
      sendToApi<GroupDetails>('PATCH', `/groups/${String(groupId)}`, { name }),
    onSuccess: useRefreshGroups(),
  });
}

/** The page of the group closes first. Loading a group that is gone would show an error. */
function useForgetGroup(groupId: number) {
  const queryClient = useQueryClient();
  return () => {
    queryClient.removeQueries({ queryKey: [...GROUPS_QUERY_KEY, 'details', groupId] });
    queryClient.removeQueries({ queryKey: [QUERY_KEY_ROOTS.games, 'group', groupId] });
    void queryClient.invalidateQueries({ queryKey: [...GROUPS_QUERY_KEY, 'list'] });
  };
}

export function useDeleteGroup(groupId: number) {
  return useMutation({
    mutationFn: () => sendToApi<undefined>('DELETE', `/groups/${String(groupId)}`),
    onSuccess: useForgetGroup(groupId),
  });
}

export function useLeaveGroup(groupId: number) {
  return useMutation({
    mutationFn: (userId: number) =>
      sendToApi<undefined>('DELETE', `/groups/${String(groupId)}/members/${String(userId)}`),
    onSuccess: useForgetGroup(groupId),
  });
}

export function useRemoveMember(groupId: number) {
  return useMutation({
    mutationFn: (userId: number) =>
      sendToApi<undefined>('DELETE', `/groups/${String(groupId)}/members/${String(userId)}`),
    onSuccess: useRefreshGroups(),
  });
}

export function useCancelInviteLink(groupId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => sendToApi<undefined>('DELETE', `/groups/${String(groupId)}/invite-link`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: getInviteLinkQueryKey(groupId) }),
  });
}

export function getInviteLinkQueryKey(groupId: number) {
  return [...GROUPS_QUERY_KEY, 'invite-link', groupId] as const;
}

/** Asking again returns the same link until it expires, so it can be loaded as any other data. */
export function requestInviteLink(groupId: number): Promise<GroupInvite> {
  return sendToApi<GroupInvite>('POST', `/groups/${String(groupId)}/invite-link`);
}

export function useSendGroupInvitation(groupId: number) {
  return useMutation({
    mutationFn: (email: string) =>
      sendToApi<undefined>('POST', `/groups/${String(groupId)}/email-invitations`, { email }),
  });
}

export function useJoinGroup(code: string) {
  return useMutation({
    mutationFn: () =>
      sendToApi<GroupDetails>('POST', `/group-invites/${encodeURIComponent(code)}/join`),
    onSuccess: useRefreshGroups(),
  });
}
