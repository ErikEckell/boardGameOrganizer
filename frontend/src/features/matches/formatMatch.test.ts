import { describe, expect, it } from 'vitest';

import { buildPlayer } from '../../test/buildMatch';
import { formatIsoDate, formatMatchDate, formatMatchResult } from './formatMatch';

const LAST_MINUTE_OF_THE_YEAR = new Date(2026, 11, 31, 23, 59);

describe('dates', () => {
  it('uses the day of this device, even at midnight', () => {
    expect(formatIsoDate(LAST_MINUTE_OF_THE_YEAR)).toBe('2026-12-31');
    expect(formatIsoDate(new Date(2027, 0, 1))).toBe('2027-01-01');
  });

  it('shows the same day that was saved', () => {
    expect(formatMatchDate('2027-01-01')).toBe('1 de enero de 2027');
  });
});

describe('formatMatchResult', () => {
  const erik = buildPlayer(1, 'erik');
  const luis = buildPlayer(2, 'Luis');

  function buildSide(players: (typeof erik)[], isWinner: boolean, name: string | null = null) {
    return { name, score: null, is_winner: isWinner, players };
  }

  it.each([
    [[buildSide([erik], true), buildSide([luis], false)], 'Ganó erik'],
    [[buildSide([erik], true), buildSide([luis], true)], 'Ganaron erik y Luis'],
    [[buildSide([erik, luis], true)], 'Ganaron erik y Luis'],
    [[buildSide([erik, luis], false)], 'Perdieron erik y Luis'],
    [[buildSide([erik], false)], 'Perdió erik'],
    [[buildSide([erik, luis], true, 'Rojos')], 'Ganó Rojos'],
    [
      [buildSide([erik], true, 'Rojos'), buildSide([luis], true, 'Azules')],
      'Ganaron Rojos y Azules',
    ],
  ])('case %#: says "%s"', (sides, sentence) => {
    expect(formatMatchResult({ sides })).toBe(sentence);
  });
});
