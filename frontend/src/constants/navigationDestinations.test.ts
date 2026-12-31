import { describe, expect, it } from 'vitest';

import { findActiveDestination, NAVIGATION_DESTINATIONS } from './navigationDestinations';

describe('findActiveDestination', () => {
  it.each([
    { pathname: '/', expectedLabel: 'Inicio' },
    { pathname: '/games', expectedLabel: 'Juegos' },
    { pathname: '/games/', expectedLabel: 'Juegos' },
    { pathname: '/games/12', expectedLabel: 'Juegos' },
    { pathname: '/matches/new', expectedLabel: 'Registrar partida' },
    { pathname: '/groups/3/games', expectedLabel: 'Grupos' },
    { pathname: '/profile', expectedLabel: 'Perfil' },
  ])('marks $expectedLabel on $pathname', ({ pathname, expectedLabel }) => {
    expect(findActiveDestination(pathname)?.label).toBe(expectedLabel);
  });

  it.each(['/no-existe', '/gamesandmore', '/matches/7', ''])(
    'marks nothing on "%s"',
    (pathname) => {
      expect(findActiveDestination(pathname)).toBeUndefined();
    },
  );
});

describe('NAVIGATION_DESTINATIONS', () => {
  it('has a different path for each destination', () => {
    const paths = NAVIGATION_DESTINATIONS.map(({ path }) => path);

    expect(new Set(paths).size).toBe(paths.length);
  });

  it.each(NAVIGATION_DESTINATIONS)('includes the short label inside "$label"', (destination) => {
    expect(destination.label).toContain(destination.shortLabel);
  });
});
