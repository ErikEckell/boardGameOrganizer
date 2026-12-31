import type { GroupGame } from './groupTypes';

const listFormatter = new Intl.ListFormat('es', { type: 'conjunction' });

export function formatMemberCount(memberCount: number): string {
  return memberCount === 1 ? '1 persona' : `${String(memberCount)} personas`;
}

/** Who has the game and who wants it. Says nothing about lists without anyone. */
export function formatGameOwners({ owners, wishers }: GroupGame): string[] {
  return [
    owners.length > 0
      ? `${owners.length === 1 ? 'Lo tiene' : 'Lo tienen'} ${listFormatter.format(owners)}`
      : null,
    wishers.length > 0
      ? `${wishers.length === 1 ? 'Lo quiere' : 'Lo quieren'} ${listFormatter.format(wishers)}`
      : null,
  ].filter((text) => text !== null);
}
