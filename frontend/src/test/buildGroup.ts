import type { GroupDetails, GroupGame } from '../features/groups/groupTypes';
import { buildGame } from './buildGame';

/** A group of two, seen by its owner. */
export function buildGroup(changes: Partial<GroupDetails> = {}): GroupDetails {
  return {
    id: 1,
    name: 'Los jueves',
    role: 'owner',
    member_count: 2,
    members: [
      { user_id: 1, username: 'erik', role: 'owner' },
      { user_id: 2, username: 'ana', role: 'member' },
    ],
    ...changes,
  };
}

export function buildGroupGame(changes: Partial<GroupGame> = {}): GroupGame {
  return { ...buildGame(), owners: [], wishers: [], ...changes };
}
