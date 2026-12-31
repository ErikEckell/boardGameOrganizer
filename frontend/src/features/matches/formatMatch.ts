import type { MatchPlayer, MatchSide, MatchSummary } from './matchTypes';

const listFormatter = new Intl.ListFormat('es', { type: 'conjunction' });
const dateFormatter = new Intl.DateTimeFormat('es', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});
const TWO_DIGITS = 2;

/** The day in this device, not in London: at night they can be different. */
export function formatIsoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(TWO_DIGITS, '0');
  const day = String(date.getDate()).padStart(TWO_DIGITS, '0');
  return `${String(date.getFullYear())}-${month}-${day}`;
}

export function parseMatchDate(isoDate: string): Date {
  // With a time but no zone, it is read as a day in this device.
  return new Date(`${isoDate}T00:00:00`);
}

export function formatMatchDate(isoDate: string): string {
  return dateFormatter.format(parseMatchDate(isoDate));
}

export function formatPlayers(players: readonly Pick<MatchPlayer, 'name'>[]): string {
  return listFormatter.format(players.map(({ name }) => name));
}

function formatSide(side: MatchSide): string {
  return side.name ?? formatPlayers(side.players);
}

/** Says who won in one sentence, whatever the mode. */
export function formatMatchResult({ sides }: Pick<MatchSummary, 'sides'>): string {
  const winners = sides.filter(({ is_winner }) => is_winner);
  const isNamedTeam = winners.length === 1 && winners[0]?.name;
  const people = winners.flatMap(({ players }) => players);
  if (winners.length === 0) {
    const losers = sides.flatMap(({ players }) => players);
    return `${losers.length === 1 ? 'Perdió' : 'Perdieron'} ${formatPlayers(losers)}`;
  }
  const isOneWinner = Boolean(isNamedTeam) || people.length === 1;
  return `${isOneWinner ? 'Ganó' : 'Ganaron'} ${listFormatter.format(winners.map(formatSide))}`;
}
