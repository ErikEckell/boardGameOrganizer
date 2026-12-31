import { formatScore, parseScore } from '../../components/ScoreField';
import type { MatchMode } from '../games/gameTypes';
import type { MatchSideForm, MatchSummary } from './matchTypes';

/** What is written on screen for one player, one team or everyone together. */
export interface SideResult {
  isWinner: boolean;
  scoreText: string;
}

export interface TeamResult extends SideResult {
  name: string;
}

/** Each mode keeps its own answers, so changing the mode by mistake loses nothing. */
export interface MatchResults {
  byPlayer: Readonly<Record<number, SideResult>>;
  teams: readonly TeamResult[];
  /** Position in `teams`. A player who is not here is in the first one. */
  teamByPlayer: Readonly<Record<number, number>>;
  everyone: SideResult;
}

export const NO_RESULT: SideResult = { isWinner: false, scoreText: '' };
export const EMPTY_TEAM: TeamResult = { ...NO_RESULT, name: '' };

export const INITIAL_RESULTS: MatchResults = {
  byPlayer: {},
  teams: [EMPTY_TEAM, EMPTY_TEAM],
  teamByPlayer: {},
  everyone: { isWinner: true, scoreText: '' },
};

export function getTeamPosition(results: MatchResults, playerId: number): number {
  return results.teamByPlayer[playerId] ?? 0;
}

/** A name for a team that was left without one. */
export function getTeamLabel(team: TeamResult | undefined, position: number): string {
  return team?.name.trim() || `Equipo ${String(position + 1)}`;
}

export function buildSides(
  mode: MatchMode,
  playerIds: readonly number[],
  results: MatchResults,
): MatchSideForm[] {
  if (mode === 'cooperative') {
    const { isWinner, scoreText } = results.everyone;
    return [
      { player_ids: [...playerIds], is_winner: isWinner, score: parseScore(scoreText), name: null },
    ];
  }
  if (mode === 'competitive') {
    return playerIds.map((playerId) => {
      const { isWinner, scoreText } = results.byPlayer[playerId] ?? NO_RESULT;
      return {
        player_ids: [playerId],
        is_winner: isWinner,
        score: parseScore(scoreText),
        name: null,
      };
    });
  }
  return results.teams
    .map(({ name, isWinner, scoreText }, position) => ({
      player_ids: playerIds.filter((playerId) => getTeamPosition(results, playerId) === position),
      is_winner: isWinner,
      score: parseScore(scoreText),
      name: name.trim() || null,
    }))
    .filter(({ player_ids }) => player_ids.length > 0);
}

/** Turns a saved match into what its form shows. */
export function readResults({ mode, sides }: Pick<MatchSummary, 'mode' | 'sides'>): MatchResults {
  const savedSides = sides.map((side) => ({
    name: side.name ?? '',
    isWinner: side.is_winner,
    scoreText: side.score === null ? '' : formatScore(side.score),
    playerIds: side.players.map(({ player_id }) => player_id),
  }));
  if (mode === 'cooperative') {
    const [everyone] = savedSides;
    return everyone ? { ...INITIAL_RESULTS, everyone } : INITIAL_RESULTS;
  }
  if (mode === 'competitive') {
    return {
      ...INITIAL_RESULTS,
      byPlayer: Object.fromEntries(
        savedSides.flatMap((side) => side.playerIds.map((playerId) => [playerId, side])),
      ),
    };
  }
  return {
    ...INITIAL_RESULTS,
    teams: savedSides,
    teamByPlayer: Object.fromEntries(
      savedSides.flatMap(({ playerIds }, position) =>
        playerIds.map((playerId) => [playerId, position]),
      ),
    ),
  };
}
