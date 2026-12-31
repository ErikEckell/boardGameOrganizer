import type { ResultCount } from './statisticsTypes';

const MINUTES_PER_HOUR = 60;
const monthFormatter = new Intl.DateTimeFormat('es', { month: 'long' });
const ANY_YEAR = 2026;

export function formatMatchCount(matchCount: number): string {
  return matchCount === 1 ? '1 partida' : `${String(matchCount)} partidas`;
}

export function formatPlayingTime(minutes: number): string {
  const hours = Math.floor(minutes / MINUTES_PER_HOUR);
  const remainingMinutes = minutes % MINUTES_PER_HOUR;
  return [
    hours > 0 ? `${String(hours)} h` : null,
    remainingMinutes > 0 || hours === 0 ? `${String(remainingMinutes)} min` : null,
  ]
    .filter((part) => part !== null)
    .join(' ');
}

/** Without matches there is no percentage, which is not the same as losing them all. */
export function formatWinPercentage({ win_percentage }: ResultCount): string {
  return win_percentage === null ? '—' : `${String(win_percentage)} %`;
}

export function formatWinCount({ win_count, match_count }: ResultCount): string {
  return match_count === 0
    ? 'Aún sin partidas'
    : `${String(win_count)} de ${formatMatchCount(match_count)}`;
}

/** The API counts months from 1, and JavaScript from 0. */
export function formatMonth(month: number): string {
  return monthFormatter.format(new Date(ANY_YEAR, month - 1, 1));
}
