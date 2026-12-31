import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { buildGame } from '../test/buildGame';
import { fillField } from '../test/fillField';
import { ERIK, mockApi } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';
import { GamesPage } from './GamesPage';

const AZUL = buildGame({
  year_published: 2017,
  minimum_players: 2,
  maximum_players: 4,
  minimum_playing_minutes: 30,
  maximum_playing_minutes: 45,
});
const HOMEMADE_GAME = buildGame({
  id: 2,
  name: 'Juego casero',
  default_match_mode: 'cooperative',
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function answerPage(games: unknown[], hasMore = false) {
  return { body: { games, has_more: hasMore } };
}

describe('GamesPage', () => {
  it('shows each game with what is known about it', async () => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'GET /games': answerPage([AZUL, HOMEMADE_GAME]) });
    renderWithProviders(<GamesPage />);

    const [azulCard, homemadeCard] = await screen.findAllByRole('listitem');

    expect(azulCard).toHaveTextContent('Azul20172 a 4 jugadores30 a 45 minutosCompetitivo');
    expect(homemadeCard).toHaveTextContent(/^Juego caseroCooperativo$/);
  });

  it.each([
    {
      source: 'BoardGameGeek',
      game: { ...AZUL, thumbnail_url: 'https://images.example/azul.png' },
    },
    { source: 'a person', game: HOMEMADE_GAME },
  ])('names BoardGameGeek only when it gave the data: $source', async ({ source, game }) => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'GET /games': answerPage([game]) });
    renderWithProviders(<GamesPage />);
    await screen.findByRole('heading', { name: game.name });

    const logo = screen.queryByRole('link', { name: 'Powered by BGG' });
    if (source === 'BoardGameGeek') {
      expect(logo).toHaveAttribute('href', 'https://boardgamegeek.com');
    } else {
      expect(logo).toBeNull();
    }
  });

  it('tells that it is loading', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => undefined)),
    );
    renderWithProviders(<GamesPage />);

    expect(screen.getByRole('progressbar', { name: 'Cargando los juegos' })).toBeInTheDocument();
  });

  it('opens the collection first and changes between lists', async () => {
    mockApi({
      'GET /auth/me': { body: ERIK },
      'GET /games': (_body, parameters) =>
        answerPage(parameters.get('list') === 'favorites' ? [AZUL] : []),
    });
    renderWithProviders(<GamesPage />);

    expect(
      await screen.findByRole('heading', { name: 'Aún no tienes juegos' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Favoritos' }));

    expect(await screen.findByRole('heading', { name: 'Azul' })).toBeInTheDocument();
  });

  it.each([
    { path: '/games?list=wishlist', title: 'Tu lista de deseos está vacía' },
    { path: '/games?list=inventada', title: 'Aún no tienes juegos' },
    { path: '/games?list=catalog', title: 'Aún no tienes juegos' },
    { path: '/games?list=', title: 'Aún no tienes juegos' },
  ])('opens $path from a link', async ({ path, title }) => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'GET /games': answerPage([]) });
    renderWithProviders(<GamesPage />, path);

    expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
  });

  it('names the list in the search and always lets the person add a game', async () => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'GET /games': answerPage([AZUL]) });
    renderWithProviders(<GamesPage />, '/games?list=wishlist');

    expect(await screen.findByLabelText('Buscar en Deseos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Deseos' })).toBePressed();
    expect(screen.getByRole('link', { name: 'Añadir juego' })).toHaveAttribute(
      'href',
      '/games/new',
    );
  });

  it('explains a search without results', async () => {
    mockApi({
      'GET /auth/me': { body: ERIK },
      'GET /games': (_body, parameters) => answerPage(parameters.has('search') ? [] : [AZUL]),
    });
    renderWithProviders(<GamesPage />);

    await fillField('Buscar en Mis juegos', '  Risk & más ');

    expect(
      await screen.findByRole('heading', { name: 'No encontramos "Risk & más"' }),
    ).toBeInTheDocument();
  });

  it('loads more games when there are more', async () => {
    mockApi({
      'GET /auth/me': { body: ERIK },
      'GET /games': (_body, parameters) =>
        parameters.get('page') === '1' ? answerPage([AZUL], true) : answerPage([HOMEMADE_GAME]),
    });
    renderWithProviders(<GamesPage />);

    await userEvent.click(await screen.findByRole('button', { name: 'Ver más juegos' }));

    expect(await screen.findByRole('heading', { name: 'Juego casero' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Azul' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ver más juegos' })).toBeNull();
  });

  it('marks a favorite and goes back if it cannot be saved', async () => {
    const { routes } = mockApi({
      'GET /auth/me': { body: ERIK },
      'GET /games': answerPage([AZUL]),
      'PUT /games/1/lists/favorites': { status: 204 },
    });
    renderWithProviders(<GamesPage />);
    const heart = await screen.findByRole('button', { name: 'Azul: favorito' });
    expect(heart).not.toBePressed();

    routes['GET /games'] = answerPage([{ ...AZUL, is_favorite: true }]);
    await userEvent.click(heart);
    await waitFor(() => {
      expect(heart).toBePressed();
    });

    routes['DELETE /games/1/lists/favorites'] = { status: 500 };
    await userEvent.click(heart);
    await waitFor(() => {
      expect(heart).toBePressed();
    });
  });

  it.each([
    {
      failure: 'the server fails',
      answer: () => Promise.resolve(Response.json({}, { status: 500 })),
    },
    { failure: 'there is no connection', answer: () => Promise.reject(new TypeError('Offline')) },
    {
      failure: 'the answer is not JSON',
      answer: () => Promise.resolve(new Response('<!doctype html>')),
    },
  ])('lets the person retry when $failure', async ({ answer }) => {
    const { fetchMock } = mockApi({});
    fetchMock.mockImplementation(answer);
    renderWithProviders(<GamesPage />);

    const alert = await screen.findByRole('alert');
    fetchMock.mockImplementation(() => Promise.resolve(Response.json(answerPage([AZUL]).body)));
    await userEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Azul' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
