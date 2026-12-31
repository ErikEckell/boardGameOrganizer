import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { buildGame, buildGameDetails } from '../test/buildGame';
import { fillField } from '../test/fillField';
import { ERIK, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const SEARCH_LABEL = '¿Qué juego quieres añadir?';
const SIMILAR_GAMES_CONFLICT = {
  status: 409,
  body: { message: 'Hay juegos con un nombre parecido.', field_errors: {} },
};

function openPage(routes: MockedRoutes) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /games': { body: { games: [], has_more: false } },
    ...routes,
  });
  renderWithProviders(<AppRoutes />, '/games/new');
  return api;
}

function receiveForm(answer: MockedAnswer) {
  return vi.fn<(form: unknown) => MockedAnswer>(() => answer);
}

async function openManualForm(name: string) {
  await fillField(SEARCH_LABEL, name);
  await userEvent.click(await screen.findByRole('button', { name: 'Añadirlo a mano' }));
}

function findGameTitle(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AddGamePage', () => {
  it('adds a game that someone already added', async () => {
    const addToWishlist = receiveForm({ status: 204 });
    openPage({
      'GET /games': (_body, parameters) => ({
        body: { games: parameters.has('search') ? [buildGame()] : [], has_more: false },
      }),
      'GET /games/1': { body: buildGameDetails() },
      'PUT /games/1/lists/wishlist': addToWishlist,
    });

    await fillField(SEARCH_LABEL, 'azul');
    await userEvent.click(await screen.findByRole('button', { name: 'Lo quiero: Azul' }));

    expect(await findGameTitle('Azul')).toBeInTheDocument();
    expect(addToWishlist).toHaveBeenCalledOnce();
  });

  it.each([
    { list: { is_in_collection: true }, text: 'En Mis juegos', offered: [] },
    { list: { is_in_wishlist: true }, text: 'En Deseos', offered: ['Lo tengo: Azul'] },
  ])('does not offer a list where the game already is: $text', async (example) => {
    openPage({ 'GET /games': { body: { games: [buildGame(example.list)], has_more: false } } });

    expect(await screen.findByText(example.text)).toBeInTheDocument();
    expect(
      screen.queryAllByRole('button', { name: /: Azul/ }).map((button) => button.ariaLabel),
    ).toEqual(example.offered);
  });

  it('tells when the game could not be saved, and lets the person try again', async () => {
    openPage({
      'GET /games': { body: { games: [buildGame()], has_more: false } },
      'PUT /games/1/lists/collection': {
        status: 500,
        body: { message: 'No se pudo guardar.', field_errors: {} },
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Lo tengo: Azul' }));

    expect(await screen.findByText('No se pudo guardar.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Lo tengo: Azul' })).toBeEnabled();
  });

  it('can still search when the catalog does not load', async () => {
    openPage({
      'GET /games': (_body, parameters) =>
        parameters.has('search')
          ? { body: { games: [buildGame()], has_more: false } }
          : { status: 500 },
    });

    await fillField(SEARCH_LABEL, 'azul');

    expect(await screen.findByRole('button', { name: 'Lo tengo: Azul' })).toBeEnabled();
  });

  it('loads the rest of a long catalog when the person reaches the last page', async () => {
    const buildPage = (firstId: number) =>
      Array.from({ length: 16 }, (_value, index) =>
        buildGame({ id: firstId + index, name: `Juego ${String(firstId + index)}` }),
      );
    openPage({
      'GET /games': (_body, parameters) =>
        parameters.get('page') === '1'
          ? { body: { games: buildPage(1), has_more: true } }
          : { body: { games: buildPage(17), has_more: false } },
    });

    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(await screen.findByText('Página 2 de 4')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(screen.getByRole('button', { name: 'Lo tengo: Juego 17' })).toBeInTheDocument();
  });

  it.each([
    { gameCount: 8, pageCount: 1 },
    { gameCount: 9, pageCount: 2 },
  ])('splits $gameCount games of the catalog in $pageCount pages', async (example) => {
    const games = Array.from({ length: example.gameCount }, (_value, index) =>
      buildGame({ id: index + 1, name: `Azul ${String(index + 1)}` }),
    );
    openPage({ 'GET /games': { body: { games, has_more: false } } });

    await screen.findByRole('button', { name: 'Lo tengo: Azul 8' });
    expect(screen.queryByRole('button', { name: 'Lo tengo: Azul 9' })).toBeNull();

    if (example.pageCount === 1) {
      expect(screen.queryByRole('button', { name: 'Siguiente' })).toBeNull();
      return;
    }
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByRole('button', { name: 'Lo tengo: Azul 9' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lo tengo: Azul 1' })).toBeNull();
  });

  it('adds a game by hand with what is known about it', async () => {
    const addGame = receiveForm({ status: 201, body: buildGameDetails({ id: 5, name: 'Casero' }) });
    openPage({
      'POST /games': addGame,
      'GET /games/5': { body: buildGameDetails({ id: 5, name: 'Casero' }) },
    });

    await openManualForm('Casero');
    await fillField('Jugadores, mínimo', '2 personas');
    await userEvent.click(screen.getByRole('button', { name: 'Cooperativo' }));
    await userEvent.click(screen.getByRole('button', { name: 'Añadir juego' }));

    expect(await findGameTitle('Casero')).toBeInTheDocument();
    expect(addGame).toHaveBeenCalledWith(
      {
        name: 'Casero',
        minimum_players: 2,
        maximum_players: null,
        minimum_playing_minutes: null,
        maximum_playing_minutes: null,
        year_published: null,
        default_match_mode: 'cooperative',
        base_game_id: null,
        game_list: 'collection',
        is_different_confirmed: false,
      },
      expect.anything(),
    );
  });

  it('saves in the wishlist a game added by hand', async () => {
    const addGame = receiveForm({ status: 201, body: buildGameDetails({ id: 5, name: 'Casero' }) });
    openPage({
      'POST /games': addGame,
      'GET /games/5': { body: buildGameDetails({ id: 5, name: 'Casero' }) },
    });

    await openManualForm('Casero');
    await userEvent.click(screen.getByRole('button', { name: 'Lo quiero' }));
    await userEvent.click(screen.getByRole('button', { name: 'Añadir juego' }));

    expect(await findGameTitle('Casero')).toBeInTheDocument();
    expect(addGame.mock.calls[0]?.[0]).toMatchObject({ game_list: 'wishlist' });
  });

  it('shows the error of each field', async () => {
    openPage({
      'POST /games': {
        status: 422,
        body: {
          message: 'Revisa los campos marcados.',
          field_errors: { maximum_players: 'El máximo no puede ser menor que el mínimo.' },
        },
      },
    });

    await openManualForm('Casero');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir juego' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Jugadores, máximo')).toHaveAccessibleDescription(
        'El máximo no puede ser menor que el mínimo.',
      );
    });
  });

  it('asks about similar names and uses the right spelling', async () => {
    const confirmName = receiveForm({ body: buildGameDetails({ name: 'Azul' }) });
    const addToCollection = receiveForm({ status: 204 });
    openPage({
      'POST /games': SIMILAR_GAMES_CONFLICT,
      'GET /games/name-matches': {
        body: { identical: null, similar: [buildGame({ name: 'Asul' })] },
      },
      'POST /games/1/names': confirmName,
      'PUT /games/1/lists/collection': addToCollection,
      'GET /games/1': { body: buildGameDetails({ name: 'Azul' }) },
    });

    await openManualForm('Azul');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir juego' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Es este: Asul' }));
    const dialog = screen.getByRole('dialog', { name: /¿Cómo se escribe\?/ });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Azul' }));

    expect(await findGameTitle('Azul')).toBeInTheDocument();
    expect(confirmName).toHaveBeenCalledWith(
      { name: 'Azul', is_correct_name: true },
      expect.anything(),
    );
    expect(addToCollection).toHaveBeenCalledOnce();
  });

  it('creates another game when none of the similar ones is it', async () => {
    const addGame = vi.fn((form: unknown) =>
      (form as { is_different_confirmed: boolean }).is_different_confirmed
        ? { status: 201, body: buildGameDetails({ id: 7, name: 'Azur' }) }
        : SIMILAR_GAMES_CONFLICT,
    );
    openPage({
      'POST /games': addGame,
      'GET /games/name-matches': { body: { identical: null, similar: [buildGame()] } },
      'GET /games/7': { body: buildGameDetails({ id: 7, name: 'Azur' }) },
    });

    await openManualForm('Azur');
    await userEvent.click(screen.getByRole('button', { name: 'Añadir juego' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Ninguno, es otro juego' }));

    expect(await findGameTitle('Azur')).toBeInTheDocument();
    expect(addGame).toHaveBeenCalledTimes(2);
  });
});
