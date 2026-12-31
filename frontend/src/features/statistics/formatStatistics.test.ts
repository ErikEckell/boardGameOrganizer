import { describe, expect, it } from 'vitest';

import {
  formatMonth,
  formatPlayingTime,
  formatWinCount,
  formatWinPercentage,
} from './formatStatistics';

describe('formatPlayingTime', () => {
  it.each([
    [0, '0 min'],
    [59, '59 min'],
    [60, '1 h'],
    [61, '1 h 1 min'],
    [1440, '24 h'],
  ])('writes %i minutes as "%s"', (minutes, text) => {
    expect(formatPlayingTime(minutes)).toBe(text);
  });
});

describe('formatWinPercentage', () => {
  it('does not take "no matches" as losing them all', () => {
    expect(formatWinPercentage({ match_count: 0, win_count: 0, win_percentage: null })).toBe('—');
    expect(formatWinPercentage({ match_count: 1, win_count: 0, win_percentage: 0 })).toBe('0 %');
  });
});

describe('formatWinCount', () => {
  it.each([
    [0, 0, 'Aún sin partidas'],
    [0, 1, '0 de 1 partida'],
    [2, 5, '2 de 5 partidas'],
  ])('writes %i wins in %i matches as "%s"', (wins, matches, text) => {
    expect(formatWinCount({ win_count: wins, match_count: matches, win_percentage: null })).toBe(
      text,
    );
  });
});

describe('formatMonth', () => {
  it.each([
    [1, 'enero'],
    [12, 'diciembre'],
  ])('names month %i', (month, name) => {
    expect(formatMonth(month)).toBe(name);
  });
});
