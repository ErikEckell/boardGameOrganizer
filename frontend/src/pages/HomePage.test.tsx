import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildMatch } from '../test/buildMatch';
import { buildStatistics } from '../test/buildStatistics';
import { ERIK, mockApi, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';
import { HomePage } from './HomePage';

function openHome(routes: MockedRoutes = {}) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /matches': { body: { matches: [], has_more: false } },
    'GET /statistics': { body: buildStatistics() },
    ...routes,
  });
  renderWithProviders(<HomePage />);
  return api;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HomePage', () => {
  it('shows only the last matches and how the person does', async () => {
    openHome({
      'GET /matches': {
        body: {
          matches: [1, 2, 3, 4].map((id) =>
            buildMatch({ id, game: { id, name: `Juego ${String(id)}`, thumbnail_url: null } }),
          ),
          has_more: false,
        },
      },
      'GET /statistics': {
        body: buildStatistics({
          match_count: 4,
          competitive: { match_count: 4, win_count: 1, win_percentage: 25 },
        }),
      },
    });

    expect(await screen.findByRole('heading', { name: 'Juego 3' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Juego 4' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Ver todas' })).toHaveAttribute('href', '/matches');
    expect(await screen.findByText('25 %')).toBeInTheDocument();
  });

  it.each<{ situation: string; routes: MockedRoutes }>([
    { situation: 'someone new', routes: {} },
    {
      situation: 'someone whose data cannot be loaded',
      routes: { 'GET /matches': { status: 500 }, 'GET /statistics': { status: 500 } },
    },
  ])('still guides $situation', async ({ routes }) => {
    const { fetchMock } = openHome(routes);

    expect(await screen.findByRole('heading', { name: 'Hola, erik' })).toBeInTheDocument();
    await waitFor(() => {
      expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(
        expect.arrayContaining([expect.stringContaining('/statistics')]),
      );
    });
    const page = within(screen.getByRole('main'));
    expect(page.getByRole('link', { name: 'Elegir un juego' })).toHaveAttribute(
      'href',
      '/what-to-play',
    );
    for (const [name, path] of [
      [/^Mis juegos/, '/games?list=collection'],
      [/^Deseos/, '/games?list=wishlist'],
      [/^Añadir un juego/, '/games/new'],
    ] as const) {
      expect(page.getByRole('link', { name })).toHaveAttribute('href', path);
    }
    await waitFor(() => {
      expect(page.queryByRole('heading', { name: 'Últimas partidas' })).toBeNull();
    });
    expect(page.queryByRole('heading', { name: 'Tus números' })).toBeNull();
  });
});
