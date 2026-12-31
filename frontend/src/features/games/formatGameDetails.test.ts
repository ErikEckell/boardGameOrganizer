import { describe, expect, it } from 'vitest';

import { formatGameDetails, formatRange } from './formatGameDetails';

describe('formatRange', () => {
  it.each([
    { minimum: 2, maximum: 4, expected: '2 a 4 jugadores' },
    { minimum: 2, maximum: 2, expected: '2 jugadores' },
    { minimum: 1, maximum: 1, expected: '1 jugador' },
    { minimum: 1, maximum: 5, expected: '1 a 5 jugadores' },
    { minimum: 3, maximum: null, expected: 'Desde 3 jugadores' },
    { minimum: 1, maximum: null, expected: 'Desde 1 jugador' },
    { minimum: null, maximum: 6, expected: 'Hasta 6 jugadores' },
    { minimum: null, maximum: 1, expected: 'Hasta 1 jugador' },
    { minimum: null, maximum: null, expected: null },
  ])('writes $minimum and $maximum as "$expected"', ({ minimum, maximum, expected }) => {
    expect(formatRange(minimum, maximum, 'jugador', 'jugadores')).toBe(expected);
  });
});

describe('formatGameDetails', () => {
  it('leaves out what is unknown', () => {
    const details = formatGameDetails({
      id: 1,
      name: 'Juego casero',
      year_published: null,
      minimum_players: null,
      maximum_players: null,
      minimum_playing_minutes: null,
      maximum_playing_minutes: null,
      default_match_mode: 'team_based',
    });

    expect(details).toEqual(['Por equipos']);
  });
});
