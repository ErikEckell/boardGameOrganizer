import { generatePath } from 'react-router';

import { ROUTE_PATHS } from '../../constants/routePaths';

export const SUGGESTIONS_GROUP_PARAMETER = 'group';

export function getGroupPath(groupId: number): string {
  return generatePath(ROUTE_PATHS.groupDetails, { groupId: String(groupId) });
}

export function getJoinGroupUrl(code: string): string {
  return `${window.location.origin}${generatePath(ROUTE_PATHS.joinGroup, { code })}`;
}

export function getGroupSuggestionsPath(groupId: number): string {
  return `${ROUTE_PATHS.suggestions}?${SUGGESTIONS_GROUP_PARAMETER}=${String(groupId)}`;
}
