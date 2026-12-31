import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithProviders } from '../test/renderWithProviders';
import { GamesPage } from './GamesPage';

const AZUL = {
  id: 1,
  name: 'Azul',
  year_published: 2017,
  minimum_players: 2,
  maximum_players: 4,
  minimum_playing_minutes: 30,
  maximum_playing_minutes: 45,
  default_match_mode: 'competitive',
};
const HOMEMADE_GAME = {
  id: 2,
  name: 'Juego casero',
  year_published: null,
  minimum_players: null,
  maximum_players: null,
  minimum_playing_minutes: null,
  maximum_playing_minutes: null,
  default_match_mode: 'cooperative',
};

function answerWith(body: unknown, status = 200) {
  return Promise.resolve(Response.json(body, { status }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GamesPage', () => {
  it('shows each game with what is known about it', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => answerWith([AZUL, HOMEMADE_GAME])),
    );
    renderWithProviders(<GamesPage />);

    const [azulCard, homemadeCard] = await screen.findAllByRole('listitem');

    expect(azulCard).toHaveTextContent('Azul20172 a 4 jugadores30 a 45 minutosCompetitivo');
    expect(homemadeCard).toHaveTextContent(/^Juego caseroCooperativo$/);
  });

  it('tells that it is loading', () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => undefined)),
    );
    renderWithProviders(<GamesPage />);

    expect(screen.getByRole('progressbar', { name: 'Cargando los juegos' })).toBeInTheDocument();
  });

  it('explains an empty list', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(() => answerWith([])),
    );
    renderWithProviders(<GamesPage />);

    expect(await screen.findByRole('heading', { name: 'Aún no hay juegos' })).toBeInTheDocument();
  });

  it.each([
    { failure: 'the server fails', answer: () => answerWith({}, 500) },
    { failure: 'there is no connection', answer: () => Promise.reject(new TypeError('Offline')) },
    {
      failure: 'the answer is not JSON',
      answer: () => Promise.resolve(new Response('<!doctype html>')),
    },
  ])('lets the person retry when $failure', async ({ answer }) => {
    const fetchMock = vi.fn(answer);
    vi.stubGlobal('fetch', fetchMock);
    renderWithProviders(<GamesPage />);

    const alert = await screen.findByRole('alert');
    fetchMock.mockImplementation(() => answerWith([AZUL]));
    await userEvent.click(within(alert).getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByRole('heading', { name: 'Azul' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
