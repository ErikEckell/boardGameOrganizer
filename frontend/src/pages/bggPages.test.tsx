import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BggConfirmations, BggSearchItem } from '../features/bgg/bggTypes';
import { AppRoutes } from '../routes/AppRoutes';
import { buildGame, buildGameDetails } from '../test/buildGame';
import { fillField } from '../test/fillField';
import { ERIK, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const SEARCH_LABEL = '¿Qué juego quieres añadir?';
const SEARCH_IN_BGG = 'Buscar en BoardGameGeek';
const ADD_BY_HAND = 'Añadirlo a mano';
const AZUL: BggSearchItem = {
  bgg_id: 230802,
  name: 'Azul',
  year_published: 2017,
  is_expansion: false,
  thumbnail_url: 'https://images.example/azul.png',
  game_id: null,
};
const FOUND_AZUL = { games: [AZUL], page_count: 1 };
const LINKED_AZUL = buildGameDetails({
  bgg_id: 230802,
  year_published: 2017,
  minimum_age: 8,
  complexity_weight: 1.77,
  bgg_average_rating: 7.74,
  thumbnail_url: 'https://images.example/azul.png',
  mechanics: ['Open Drafting', 'Pattern Building'],
  description: `Introduced by the Moors.\n${'Players draft tiles. '.repeat(10)}`,
});

function openPage(path: string, routes: MockedRoutes) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /games': { body: { games: [], has_more: false } },
    'GET /bgg/availability': { body: { is_available: true } },
    'GET /bgg/games': { body: FOUND_AZUL },
    ...routes,
  });
  const { container } = renderWithProviders(<AppRoutes />, path);
  return { ...api, container };
}

function receiveForm(answer: (form: unknown) => MockedAnswer) {
  return vi.fn<(form: unknown) => MockedAnswer>(answer);
}

function countBggSearches(fetchMock: ReturnType<typeof mockApi>['fetchMock']) {
  return fetchMock.mock.calls.filter(([url]) => url.includes('/bgg/games?')).length;
}

function press(name: string) {
  return screen.findByRole('button', { name }).then((button) => userEvent.click(button));
}

function findPageTitle(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('adding a game from BoardGameGeek', () => {
  it.each([
    { label: 'Lo tengo', gameList: 'collection' },
    { label: 'Lo quiero', gameList: 'wishlist' },
  ])('searches once the person stops writing, and saves with "$label"', async (example) => {
    const addGame = receiveForm(() => ({ body: { game: LINKED_AZUL, similar_games: [] } }));
    const { container, fetchMock } = openPage('/games/new', {
      'POST /bgg/games': addGame,
      'GET /games/1': { body: LINKED_AZUL },
    });

    const searchField = await screen.findByLabelText(SEARCH_LABEL);
    for (const value of ['az', 'azu', 'azul']) {
      fireEvent.change(searchField, { target: { value } });
    }
    await screen.findByRole('button', { name: 'Lo tengo: Azul 2017' });
    expect(countBggSearches(fetchMock)).toBe(1);
    expect(container.querySelector('img')).toHaveAttribute('src', AZUL.thumbnail_url);
    await press(`${example.label}: Azul 2017`);

    expect(await findPageTitle('Azul')).toBeInTheDocument();
    expect(addGame.mock.calls[0]?.[0]).toEqual({
      bgg_id: 230802,
      searched_name: 'Azul',
      game_list: example.gameList,
      is_different_confirmed: false,
    });
  });

  it.each([
    { answer: 'Es este: Asul', decision: { same_game_id: 7, is_different_confirmed: false } },
    { answer: 'Ninguno, es otro juego', decision: { is_different_confirmed: true } },
  ])('asks about similar games, and accepts "$answer"', async ({ answer, decision }) => {
    const addGame = receiveForm((form) =>
      (form as { is_different_confirmed: boolean }).is_different_confirmed ||
      'same_game_id' in (form as object)
        ? { body: { game: LINKED_AZUL, similar_games: [] } }
        : { body: { game: null, similar_games: [buildGame({ id: 7, name: 'Asul' })] } },
    );
    openPage('/games/new', { 'POST /bgg/games': addGame, 'GET /games/1': { body: LINKED_AZUL } });

    await fillField(SEARCH_LABEL, 'azul');
    await press('Lo quiero: Azul 2017');
    await press(answer);

    expect(await findPageTitle('Azul')).toBeInTheDocument();
    expect(addGame.mock.lastCall?.[0]).toMatchObject({ ...decision, game_list: 'wishlist' });
  });

  it('adds by hand when BoardGameGeek fails or knows nothing', async () => {
    const message = 'BoardGameGeek no responde. Puedes añadir el juego a mano.';
    const { routes, fetchMock } = openPage('/games/new', {
      'GET /bgg/games': { status: 503, body: { message, field_errors: {} } },
    });

    await fillField(SEARCH_LABEL, 'casero');
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: ADD_BY_HAND })).toBeInTheDocument();
    expect(countBggSearches(fetchMock)).toBe(1);
    routes['GET /bgg/games'] = { body: { games: [], page_count: 0 } };
    await press('Reintentar');

    expect(await screen.findByText(/no tiene ningún juego llamado “casero”/)).toBeInTheDocument();
    await press(ADD_BY_HAND);
    expect(screen.getByRole('textbox', { name: 'Nombre del juego' })).toHaveValue('casero');
  });

  it('does not search in BoardGameGeek without access to it', async () => {
    const { fetchMock } = openPage('/games/new', {
      'GET /bgg/availability': { body: { is_available: false } },
    });

    await fillField(SEARCH_LABEL, 'azul');

    expect(await screen.findByRole('button', { name: ADD_BY_HAND })).toBeInTheDocument();
    expect(countBggSearches(fetchMock)).toBe(0);
  });

  it('also adds by hand when none of the games found is the right one', async () => {
    openPage('/games/new', {});

    await fillField(SEARCH_LABEL, 'azul casero');
    await screen.findByRole('button', { name: 'Lo tengo: Azul 2017' });
    expect(screen.getByText('¿No encuentras lo que buscas?')).toBeInTheDocument();
    await press(ADD_BY_HAND);

    expect(screen.getByRole('textbox', { name: 'Nombre del juego' })).toHaveValue('azul casero');
  });

  it('shows the games in pages, and another search starts at the first one', async () => {
    const { fetchMock } = openPage('/games/new', {
      'GET /bgg/games': (_body, parameters) => {
        const page = Number(parameters.get('page'));
        const name = `${String(parameters.get('search'))} ${String(page)}`;
        return { body: { games: [{ ...AZUL, bgg_id: page, name }], page_count: 2 } };
      },
    });

    await fillField(SEARCH_LABEL, 'azul');
    await screen.findByRole('button', { name: 'Lo tengo: azul 1 2017' });
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await press('Siguiente');
    await screen.findByRole('button', { name: 'Lo tengo: azul 2 2017' });
    expect(screen.queryByRole('button', { name: 'Lo tengo: azul 1 2017' })).toBeNull();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();

    await press('Anterior');
    await screen.findByRole('button', { name: 'Lo tengo: azul 1 2017' });
    expect(countBggSearches(fetchMock)).toBe(2);

    await press('Siguiente');
    await fillField(SEARCH_LABEL, 'catan');
    expect(
      await screen.findByRole('button', { name: 'Lo tengo: catan 1 2017' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 2')).toBeInTheDocument();
  });

  it('lets the person retry a page that failed', async () => {
    const { routes } = openPage('/games/new', {
      'GET /bgg/games': { body: { ...FOUND_AZUL, page_count: 2 } },
    });
    await fillField(SEARCH_LABEL, 'azul');
    await screen.findByRole('button', { name: 'Lo tengo: Azul 2017' });

    routes['GET /bgg/games'] = { status: 503, body: { message: 'No responde.', field_errors: {} } };
    await press('Siguiente');
    expect(await screen.findByText('No responde.')).toBeInTheDocument();
    routes['GET /bgg/games'] = {
      body: { games: [{ ...AZUL, bgg_id: 5, name: 'Azul Duel' }], page_count: 2 },
    };
    await press('Reintentar');

    expect(await screen.findByRole('button', { name: 'Lo tengo: Azul Duel 2017' })).toBeEnabled();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
  });

  it('explains a page whose games are all in the catalog', async () => {
    openPage('/games/new', {
      'GET /games': { body: { games: [buildGame()], has_more: false } },
      'GET /bgg/games': { body: { games: [{ ...AZUL, game_id: 1 }], page_count: 2 } },
    });

    await fillField(SEARCH_LABEL, 'azul');

    expect(
      await screen.findByText('Los juegos de esta página ya están en Meeplario.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeEnabled();
  });

  it('waits for the second letter', async () => {
    const { fetchMock } = openPage('/games/new', {});

    await fillField(SEARCH_LABEL, ' g ');
    expect(await screen.findByText('Escribe al menos 2 letras.')).toBeInTheDocument();
    expect(countBggSearches(fetchMock)).toBe(0);

    await fillField(SEARCH_LABEL, 'go');
    expect(await screen.findByRole('button', { name: 'Lo tengo: Azul 2017' })).toBeInTheDocument();
  });

  it('shows once a game that is already in the catalog', async () => {
    const otherAzul = { ...AZUL, bgg_id: 5, name: 'Azul Duel', game_id: 9 };
    openPage('/games/new', {
      'GET /games': { body: { games: [buildGame()], has_more: false } },
      'GET /bgg/games': { body: { games: [{ ...AZUL, game_id: 1 }, otherAzul], page_count: 1 } },
    });

    await fillField(SEARCH_LABEL, 'azul');

    expect(await screen.findByRole('button', { name: 'Lo tengo: Azul Duel 2017' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Lo tengo: Azul' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: 'Lo tengo: Azul 2017' })).toBeNull();
  });

  it('remembers what was added without asking BoardGameGeek again', async () => {
    const { routes, fetchMock } = openPage('/games/new', {
      'POST /bgg/games': { body: { game: LINKED_AZUL, similar_games: [] } },
      'GET /games/1': { body: LINKED_AZUL },
    });
    await fillField(SEARCH_LABEL, 'azul');
    await press('Lo tengo: Azul 2017');
    await findPageTitle('Azul');

    routes['GET /games'] = {
      body: { games: [buildGame({ is_in_collection: true })], has_more: false },
    };
    await userEvent.click(screen.getAllByRole('link', { name: 'Juegos' })[0] as HTMLElement);
    await userEvent.click(await screen.findByRole('link', { name: 'Añadir juego' }));
    await fillField(SEARCH_LABEL, 'azul');

    expect(await screen.findByText('No hay más juegos con ese nombre.')).toBeInTheDocument();
    expect(screen.getByText('En Mis juegos')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /: Azul/ })).toBeNull();
    expect(countBggSearches(fetchMock)).toBe(1);
  });
});

describe('data of BoardGameGeek in a game', () => {
  it('shows it with its source, and the rest of the text on demand', async () => {
    openPage('/games/1', { 'GET /games/1': { body: LINKED_AZUL } });

    expect(await screen.findByText('Dificultad: 1,8 de 5')).toBeInTheDocument();
    expect(screen.getByText('Desde 8 años')).toBeInTheDocument();
    expect(screen.getByText('Nota media en BoardGameGeek: 7,7 de 10')).toBeInTheDocument();
    expect(screen.getByText('Open Drafting · Pattern Building')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Powered by BGG/ })).toHaveAttribute(
      'href',
      'https://boardgamegeek.com/boardgame/230802',
    );
    await press('Leer más');
    expect(screen.getByRole('button', { name: 'Leer menos' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
  });

  it('shows a drawing when the cover does not load', async () => {
    const { container } = openPage('/games/1', { 'GET /games/1': { body: LINKED_AZUL } });
    await findPageTitle('Azul');
    const image = await waitFor(() => {
      const element = container.querySelector('img');
      expect(element).toHaveAttribute('src', LINKED_AZUL.thumbnail_url);
      return element as HTMLImageElement;
    });

    fireEvent.error(image);

    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByTestId('CasinoOutlinedIcon')).toBeInTheDocument();
  });

  it('completes a game added by hand, even if it becomes another game', async () => {
    const linkGame = receiveForm(() => ({ body: { ...LINKED_AZUL, id: 2 } }));
    openPage('/games/1', {
      'GET /games/1': { body: buildGameDetails({ name: 'Asul', can_link: true }) },
      'GET /games/2': { body: { ...LINKED_AZUL, id: 2 } },
      'PUT /games/1/bgg-link': linkGame,
    });

    await press(SEARCH_IN_BGG);
    const dialog = await screen.findByRole('dialog', { name: '¿Cuál es este juego?' });
    expect(within(dialog).getByRole('searchbox', { name: 'Nombre del juego' })).toHaveValue('Asul');
    await press('Es este Azul 2017');

    expect(await findPageTitle('Azul')).toBeInTheDocument();
    expect(linkGame.mock.calls[0]?.[0]).toEqual({ bgg_id: 230802 });
  });

  it('goes back to what was written', async () => {
    const { routes } = openPage('/games/1', {
      'GET /games/1': { body: { ...LINKED_AZUL, can_undo_link: true } },
      'DELETE /games/1/bgg-link': { body: buildGameDetails() },
    });
    const undo = await screen.findByRole('button', { name: 'Estos datos son de otro juego' });

    routes['GET /games/1'] = { body: buildGameDetails({ can_link: true }) };
    await userEvent.click(undo);

    expect(await screen.findByRole('button', { name: SEARCH_IN_BGG })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Powered by BGG/ })).toBeNull();
  });
});

describe('games to confirm', () => {
  const confirmations: BggConfirmations = {
    questions: [
      {
        game: { id: 3, name: 'Poker' },
        candidates: [
          { bgg_id: 10, name: 'Poker', year_published: 1998, thumbnail_url: null },
          { bgg_id: 11, name: 'Poker', year_published: null, thumbnail_url: null },
        ],
      },
    ],
    linked_games: [{ game: { id: 1, name: 'Azul' }, year_published: 2017, thumbnail_url: null }],
  };
  const nothing: BggConfirmations = { questions: [], linked_games: [] };

  it('are announced at home', async () => {
    openPage('/', { 'GET /bgg/confirmations': { body: confirmations } });

    expect(await screen.findByText('2 juegos necesitan tu confirmación.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Revisar' }));

    expect(await findPageTitle('Confirmar juegos')).toBeInTheDocument();
  });

  it.each([
    { answer: 'Es este: Poker 1998', request: 'PUT /games/3/bgg-link' },
    { answer: 'Es este: Poker', request: 'PUT /games/3/bgg-link' },
    { answer: 'Ninguno es', request: 'POST /games/3/bgg-link/dismissal' },
    { answer: 'Está bien: Azul', request: 'POST /games/1/bgg-link/acceptance' },
    { answer: 'Es otro juego: Azul', request: 'DELETE /games/1/bgg-link' },
  ])('are answered with "$answer"', async ({ answer, request }) => {
    const { routes } = openPage('/games/confirmations', {
      'GET /bgg/confirmations': { body: confirmations },
    });
    routes[request] = () => {
      routes['GET /bgg/confirmations'] = { body: nothing };
      return { body: buildGameDetails() };
    };

    await press(answer);

    expect(await screen.findByText('No hay nada que confirmar')).toBeInTheDocument();
  });

  it('stay when the answer could not be saved', async () => {
    const message = 'BoardGameGeek no responde.';
    openPage('/games/confirmations', {
      'GET /bgg/confirmations': { body: confirmations },
      'PUT /games/3/bgg-link': { status: 503, body: { message, field_errors: {} } },
    });

    await press('Es este: Poker 1998');

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ninguno es' })).toBeEnabled();
  });
});
