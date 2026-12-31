import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ERIK, mockApi } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppRoutes } from './AppRoutes';

function renderRoute(path: string) {
  renderWithProviders(<AppRoutes />, path);
}

beforeEach(() => {
  mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /games': { body: { games: [], has_more: false } },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AppRoutes', () => {
  it('shows the home page', async () => {
    renderRoute('/');

    expect(await screen.findByRole('heading', { name: 'Meeplario' })).toBeInTheDocument();
  });

  it.each([
    { linkName: 'Juegos', heading: 'Juegos' },
    { linkName: 'Registrar partida', heading: 'Registrar partida' },
    { linkName: 'Grupos', heading: 'Tus grupos' },
    { linkName: 'Perfil', heading: 'Tu perfil' },
    { linkName: 'Inicio', heading: 'Meeplario' },
  ])('opens $heading from the navigation', async ({ linkName, heading }) => {
    renderRoute('/no-existe');

    await userEvent.click(await screen.findByRole('link', { name: linkName }));

    expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
  });

  it.each(['/no-existe', '/groups/3/otra', '/%20'])(
    'explains that %s does not exist',
    async (path) => {
      renderRoute(path);

      expect(
        await screen.findByRole('heading', { name: 'No encontramos esta página' }),
      ).toBeInTheDocument();
    },
  );

  it('goes back home from an unknown page', async () => {
    renderRoute('/no-existe');

    await userEvent.click(await screen.findByRole('link', { name: 'Volver al inicio' }));

    expect(await screen.findByRole('heading', { name: 'Meeplario' })).toBeInTheDocument();
  });
});
