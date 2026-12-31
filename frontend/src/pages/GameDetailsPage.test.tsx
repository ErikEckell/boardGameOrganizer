import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { buildGame, buildGameDetails } from '../test/buildGame';
import { fillField } from '../test/fillField';
import { ERIK, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

function openPage(path: string, routes: MockedRoutes) {
  const api = mockApi({ 'GET /auth/me': { body: ERIK }, ...routes });
  renderWithProviders(<AppRoutes />, path);
  return api;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GameDetailsPage', () => {
  it('shows expansions and base games', async () => {
    openPage('/games/1', {
      'GET /games/1': {
        body: buildGameDetails({
          base_games: [buildGame({ id: 2, name: 'Catan' })],
          expansions: [buildGame({ id: 3, name: 'Catan Piratas' })],
        }),
      },
    });

    expect(await screen.findByRole('heading', { name: 'Es una expansión de' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /^Catan Piratas/ })).toHaveAttribute(
      'href',
      '/games/3',
    );
  });

  it('moves a game from the wishlist to the collection', async () => {
    const { routes } = openPage('/games/1', {
      'GET /games/1': { body: buildGameDetails({ is_in_wishlist: true }) },
      'PUT /games/1/lists/collection': { status: 204 },
    });
    expect(await screen.findByRole('button', { name: 'Lo quiero' })).toBePressed();

    routes['GET /games/1'] = { body: buildGameDetails({ is_in_collection: true }) };
    await userEvent.click(screen.getByRole('button', { name: 'Lo tengo' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Lo tengo' })).toBePressed();
    });
    expect(screen.queryByRole('button', { name: 'Lo quiero' })).toBeNull();
  });

  it.each([
    { lists: {}, links: [] },
    { lists: { is_in_wishlist: true }, links: ['/games?list=wishlist'] },
    {
      lists: { is_in_collection: true, is_favorite: true },
      links: ['/games?list=collection', '/games?list=favorites'],
    },
  ])('tells in which lists the game is: $links', async ({ lists, links }) => {
    openPage('/games/1', { 'GET /games/1': { body: buildGameDetails(lists) } });

    const status = await screen.findByText(
      links.length > 0 ? 'Guardado en' : 'Aún no está en ninguna de tus listas.',
    );
    const listLinks = within(status.parentElement as HTMLElement).queryAllByRole('link');

    expect(listLinks.map((link) => link.getAttribute('href'))).toEqual(links);
  });

  it.each(['/games/0', '/games/azul', '/games/99999999999999999999'])(
    'explains that %s does not exist',
    async (path) => {
      openPage(path, {
        'GET /games/0': {
          status: 404,
          body: { message: 'No encontramos este juego.', field_errors: {} },
        },
      });

      expect(await screen.findByText('No encontramos este juego.')).toBeInTheDocument();
    },
  );
});

describe('EditGamePage', () => {
  it('saves the changes and returns to the game', async () => {
    const saveGame = vi.fn<(form: unknown) => MockedAnswer>(() => ({ body: buildGameDetails() }));
    openPage('/games/1/edit', {
      'GET /games': { body: { games: [], has_more: false } },
      'GET /games/1': {
        body: buildGameDetails({
          can_edit: true,
          minimum_players: 2,
          base_games: [buildGame({ id: 2, name: 'Catan' })],
        }),
      },
      'PUT /games/1': saveGame,
    });

    expect(await screen.findByLabelText('Juego base')).toHaveValue('Catan');
    await fillField('Jugadores, mínimo', '');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Azul' })).toBeInTheDocument();
    expect(saveGame.mock.calls[0]?.[0]).toMatchObject({ minimum_players: null, base_game_id: 2 });
  });

  it('does not let others edit the game', async () => {
    openPage('/games/1/edit', { 'GET /games/1': { body: buildGameDetails() } });

    expect(
      await screen.findByRole('heading', { name: 'No puedes editar este juego' }),
    ).toBeInTheDocument();
  });
});
