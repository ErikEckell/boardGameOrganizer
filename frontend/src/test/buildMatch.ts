import type { AvailablePlayer, MatchPlayer, MatchSummary } from '../features/matches/matchTypes';

export function buildPlayer(
  playerId: number,
  name: string,
  changes: Partial<MatchPlayer> = {},
): MatchPlayer {
  return { player_id: playerId, name, is_guest: false, can_invite: false, ...changes };
}

export function buildAvailablePlayer(
  playerId: number,
  name: string,
  changes: Partial<AvailablePlayer> = {},
): AvailablePlayer {
  return { player_id: playerId, name, is_guest: false, is_current_user: false, ...changes };
}

/** Erik won against Luis, who has no account. */
export function buildMatch(changes: Partial<MatchSummary> = {}): MatchSummary {
  return {
    id: 5,
    game: { id: 1, name: 'Azul', thumbnail_url: null },
    group: null,
    played_on: '2026-12-01',
    duration_minutes: null,
    notes: null,
    mode: 'competitive',
    sides: [
      { name: null, score: 61.5, is_winner: true, players: [buildPlayer(1, 'erik')] },
      {
        name: null,
        score: null,
        is_winner: false,
        players: [buildPlayer(2, 'Luis', { is_guest: true, can_invite: true })],
      },
    ],
    expansions: [],
    is_won: true,
    can_edit: true,
    ...changes,
  };
}
