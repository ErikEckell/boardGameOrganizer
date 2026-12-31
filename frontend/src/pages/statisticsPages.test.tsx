import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { buildGameDetails } from '../test/buildGame';
import { buildGroup } from '../test/buildGroup';
import { buildStatistics } from '../test/buildStatistics';
import { fillField } from '../test/fillField';
import { ERIK, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const NO_REVIEWS = {
  average_rating: null,
  review_count: 0,
  own_review: null,
  can_review: true,
  reviews: [],
  has_more: false,
};

const AZUL = { id: 1, name: 'Azul', thumbnail_url: 'https://images.example/azul.png' };
const BRASS = { id: 2, name: 'Brass', thumbnail_url: null };

function listCoverAddresses(container: HTMLElement) {
  return [...container.querySelectorAll('img')].map(({ src }) => src);
}

const PLAYED = buildStatistics({
  match_count: 3,
  distinct_game_count: 1,
  minutes_played: 90,
  competitive: { match_count: 3, win_count: 1, win_percentage: 33 },
  best_win_streak: 1,
  most_played_games: [{ game: AZUL, match_count: 3, win_count: 1, best_score: 61.5 }],
  frequent_companions: [
    { name: 'Luis', match_count: 2 },
    { name: 'Luis', match_count: 1 },
  ],
  unplayed_games: [{ id: 2, name: 'Scythe', thumbnail_url: null }],
  years: [2026, 2025],
});

function openPage(path: string, routes: MockedRoutes = {}) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /groups': { body: [buildGroup()] },
    'GET /games/1': { body: buildGameDetails({ is_in_collection: true }) },
    'GET /games/1/reviews': { body: NO_REVIEWS },
    'GET /matches': { body: { matches: [], has_more: false } },
    'GET /statistics': { body: PLAYED },
    'GET /achievements': { body: [] },
    ...routes,
  });
  renderWithProviders(<AppRoutes />, path);
  return api;
}

async function press(name: string) {
  await userEvent.click(await screen.findByRole('button', { name }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('reviews of a game', () => {
  it('asks for a rating, saves the review and shows it', async () => {
    const save = vi.fn<(form: unknown) => MockedAnswer>(() => ({ status: 204 }));
    const { routes } = openPage('/games/1', { 'PUT /games/1/review': save });

    await press('Escribir una reseña');
    await fillField('Comentario', 'Precioso');
    await press('Guardar');
    expect(await screen.findByText('Elige una nota.')).toBeInTheDocument();
    expect(save).not.toHaveBeenCalled();

    routes['GET /games/1/reviews'] = {
      body: {
        ...NO_REVIEWS,
        average_rating: 8.25,
        review_count: 2,
        own_review: { rating: 9, comment: 'Precioso' },
        reviews: [
          { username: 'ana', rating: 7, comment: null, updated_at: '2026-12-01T00:00:00Z' },
        ],
      },
    };
    await press('9 de 10');
    await press('Guardar');

    expect(await screen.findByText('Tu nota: 9 de 10')).toBeInTheDocument();
    expect(screen.getByText('ana: 7 de 10')).toBeInTheDocument();
    expect(screen.getByText('8,3 de 10 · 2 reseñas')).toBeInTheDocument();
    expect(save.mock.calls[0]?.[0]).toEqual({ rating: 9, comment: 'Precioso' });
  });

  it('starts from the saved review, and asks before deleting it', async () => {
    const remove = vi.fn<() => MockedAnswer>(() => ({ status: 204 }));
    const { routes } = openPage('/games/1', {
      'GET /games/1/reviews': {
        body: {
          ...NO_REVIEWS,
          average_rating: 6,
          review_count: 1,
          own_review: { rating: 6, comment: null },
        },
      },
      'DELETE /games/1/review': remove,
    });

    await press('Cambiar tu reseña');
    expect(screen.getByRole('button', { name: '6 de 10' })).toBePressed();
    await press('Cerrar');
    await press('Borrar');
    expect(remove).not.toHaveBeenCalled();
    routes['GET /games/1/reviews'] = { body: NO_REVIEWS };
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Borrar' }),
    );

    expect(await screen.findByText('Aún no hay reseñas de este juego.')).toBeInTheDocument();
  });

  it('explains how to review a game that is not owned', async () => {
    openPage('/games/1', {
      'GET /games/1/reviews': { body: { ...NO_REVIEWS, can_review: false } },
    });

    expect(await screen.findByText(/márcalo primero en «Lo tengo»/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Escribir una reseña' })).toBeNull();
  });
});

describe('RankingsPage', () => {
  it('changes between the rankings and keeps shared positions', async () => {
    openPage('/rankings', {
      'GET /rankings/personal': { body: [] },
      'GET /rankings/groups/1': {
        body: [
          { position: 1, game: AZUL, average_rating: 8, review_count: 1 },
          { position: 1, game: BRASS, average_rating: 8, review_count: 2 },
        ],
      },
    });

    expect(await screen.findByText('Aún no hay notas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'Ranking de' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Los jueves' }));

    const list = await screen.findByRole('list', { name: 'Ranking de juegos' });
    expect(within(list).getAllByText('1')).toHaveLength(2);
    expect(listCoverAddresses(list)).toEqual([AZUL.thumbnail_url]);
    expect(within(list).getByRole('link', { name: /Brass/ })).toHaveAttribute('href', '/games/2');
    expect(within(list).getByText('2 reseñas')).toBeInTheDocument();
  });

  it('shows the personal ranking when the group is not one of theirs', async () => {
    openPage('/rankings?of=99', { 'GET /rankings/personal': { body: [] } });

    expect(await screen.findByText('Aún no hay notas')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Ranking de' })).toHaveTextContent('Mis notas');
  });
});

describe('StatisticsPage', () => {
  it('shows the numbers, and two people with the same name apart', async () => {
    openPage('/statistics', {
      'GET /achievements': {
        body: [
          {
            code: 'ten_matches',
            name: 'Habitual',
            description: 'Juega 10 partidas.',
            goal: 10,
            progress: 3,
            is_unlocked: false,
          },
        ],
      },
    });

    expect(await screen.findByText('33 %')).toBeInTheDocument();
    expect(screen.getByText('1 de 3 partidas')).toBeInTheDocument();
    expect(screen.getByText('1 h 30 min')).toBeInTheDocument();
    expect(screen.getAllByText('Luis')).toHaveLength(2);
    expect(screen.getByText('Tienes 1 juego que aún no has jugado.')).toBeInTheDocument();
    expect(await screen.findByRole('progressbar', { name: 'Avance de Habitual' })).toHaveAttribute(
      'aria-valuenow',
      '30',
    );
  });

  it('shows the summary of one year', async () => {
    const read = vi.fn<(body: unknown, parameters: URLSearchParams) => MockedAnswer>(
      (_body, parameters) => ({
        body: parameters.has('year') ? { ...PLAYED, busiest_month: 1 } : PLAYED,
      }),
    );
    openPage('/statistics', { 'GET /statistics': read });

    await userEvent.click(await screen.findByRole('combobox', { name: 'Año' }));
    await userEvent.click(screen.getByRole('option', { name: '2025' }));

    expect(await screen.findByRole('heading', { level: 1, name: 'Tu 2025' })).toBeInTheDocument();
    expect(await screen.findByText('Jugaste más en enero')).toBeInTheDocument();
    expect(read.mock.lastCall?.[1].get('year')).toBe('2025');
  });

  it('guides someone who has not played', async () => {
    openPage('/statistics', { 'GET /statistics': { body: buildStatistics() } });

    expect(await screen.findByText('Aún no has jugado partidas')).toBeInTheDocument();
    // The navigation has a link with the same name.
    const page = within(screen.getByRole('main'));
    expect(page.getByRole('link', { name: 'Registrar partida' })).toBeInTheDocument();
  });
});

describe('results next to the matches', () => {
  it('shows how the person does at the game', async () => {
    openPage('/games/1');

    expect(
      await screen.findByText('Jugaste 3 partidas · ganaste 1 · mejor puntaje 61,5'),
    ).toBeInTheDocument();
  });

  it('shows who won most in the group', async () => {
    openPage('/groups/1?view=matches', {
      'GET /groups/1': { body: buildGroup() },
      'GET /groups/1/statistics': {
        body: {
          match_count: 2,
          minutes_played: 0,
          most_played_games: [],
          players: [{ name: 'ana', match_count: 2, win_count: 2, win_percentage: 100 }],
        },
      },
    });

    const list = await screen.findByRole('list', { name: 'Quién ganó más' });
    await waitFor(() => {
      expect(within(list).getByText('Ganó 2 de 2 partidas')).toBeInTheDocument();
    });
    expect(within(list).getByText('100 %')).toBeInTheDocument();
  });
});
