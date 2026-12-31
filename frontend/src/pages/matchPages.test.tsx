import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { formatIsoDate } from '../features/matches/formatMatch';
import { AppRoutes } from '../routes/AppRoutes';
import { buildGame, buildGameDetails } from '../test/buildGame';
import { buildGroup } from '../test/buildGroup';
import { buildAvailablePlayer, buildMatch, buildPlayer } from '../test/buildMatch';
import { fillField } from '../test/fillField';
import { ERIK, LOGGED_OUT, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const TOKEN = 'secret-token';

function openPage(path: string, routes: MockedRoutes = {}) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /groups': { body: [] },
    'GET /matches': { body: { matches: [], has_more: false } },
    'GET /matches/5': { body: buildMatch() },
    'GET /games/1': { body: buildGameDetails() },
    'GET /match-options/games': { body: { games: [buildGame()], has_more: false } },
    'GET /match-options/players': {
      body: [
        buildAvailablePlayer(1, 'erik', { is_current_user: true }),
        buildAvailablePlayer(2, 'Luis', { is_guest: true }),
      ],
    },
    ...routes,
  });
  renderWithProviders(<AppRoutes />, path);
  return api;
}

function spyOnSave() {
  return vi.fn<(form: unknown) => MockedAnswer>(() => ({ status: 201, body: buildMatch() }));
}

async function press(name: string) {
  await userEvent.click(await screen.findByRole('button', { name }));
}

beforeEach(() => {
  vi.stubGlobal('scrollTo', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RecordMatchPage', () => {
  it('records a match in three steps, with the usual answers already given', async () => {
    const save = spyOnSave();
    openPage('/matches/new', { 'POST /matches': save });

    await userEvent.click(await screen.findByLabelText('¿A qué jugaron?'));
    await userEvent.click(await screen.findByRole('option', { name: 'Azul' }));
    await press('Siguiente');
    expect(await screen.findByRole('button', { name: 'erik (tú)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await press('Luis');
    await press('Siguiente');
    await press('Ganó Luis');
    await fillField('Puntaje de Luis', '61,5');
    await press('Guardar partida');

    expect(await screen.findByRole('heading', { level: 1, name: 'Azul' })).toBeInTheDocument();
    expect(save.mock.calls[0]?.[0]).toEqual({
      game_id: 1,
      group_id: null,
      played_on: formatIsoDate(new Date()),
      duration_minutes: null,
      notes: '',
      mode: 'competitive',
      sides: [
        { player_ids: [1], is_winner: false, score: null, name: null },
        { player_ids: [2], is_winner: true, score: 61.5, name: null },
      ],
      expansion_game_ids: [],
    });
  });

  it('starts with the game and the group it was opened from', async () => {
    const save = spyOnSave();
    openPage('/matches/new?game=1&group=1', {
      'GET /groups': { body: [buildGroup()] },
      'GET /games/1': {
        body: buildGameDetails({
          default_match_mode: 'cooperative',
          expansions: [buildGame({ id: 9, name: 'Azul Extra' })],
        }),
      },
      'POST /matches': save,
    });

    expect(await screen.findByLabelText('¿A qué jugaron?')).toHaveValue('Azul');
    await press('Siguiente');
    await screen.findByRole('button', { name: 'erik (tú)' });
    await press('Siguiente');
    await press('Perdieron');
    await press('Azul Extra');
    await press('Guardar partida');

    await waitFor(() => {
      expect(save.mock.calls[0]?.[0]).toMatchObject({
        group_id: 1,
        mode: 'cooperative',
        sides: [{ player_ids: [1], is_winner: false }],
        expansion_game_ids: [9],
      });
    });
  });

  it('makes teams', async () => {
    const save = spyOnSave();
    openPage('/matches/new?game=1', { 'POST /matches': save });

    await press('Siguiente');
    await press('Luis');
    await press('Siguiente');
    await press('Por equipos');
    await userEvent.click(screen.getByRole('combobox', { name: 'Equipo de Luis' }));
    await userEvent.click(screen.getByRole('option', { name: 'Equipo 2' }));
    await fillField('Nombre del equipo 2', 'Rojos');
    await press('Ganó Rojos');
    await press('Guardar partida');

    await waitFor(() => {
      expect(save.mock.calls[0]?.[0]).toMatchObject({
        sides: [
          { player_ids: [1], is_winner: false, name: null },
          { player_ids: [2], is_winner: true, name: 'Rojos' },
        ],
      });
    });
  });

  it('asks for what is missing before the next step', async () => {
    openPage('/matches/new');

    await press('Siguiente');
    expect(await screen.findByText('Elige a qué jugaron.')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('¿A qué jugaron?'));
    await userEvent.click(await screen.findByRole('option', { name: 'Azul' }));
    await fillField('¿Qué día?', '');
    await press('Siguiente');
    expect(await screen.findByText('Elige qué día jugaron.')).toBeInTheDocument();
  });

  it('needs at least one person', async () => {
    openPage('/matches/new?game=1');

    await press('Siguiente');
    await press('erik (tú)');
    await press('Siguiente');

    expect(await screen.findByText('Elige al menos a una persona.')).toBeInTheDocument();
  });

  it('adds someone without an account and chooses them, without leaving the step', async () => {
    openPage('/matches/new?game=1', {
      'POST /guests': { body: buildAvailablePlayer(3, 'Marta', { is_guest: true }) },
    });

    await press('Siguiente');
    await press('Añadir a alguien sin cuenta');
    await fillField('Nombre de la persona', 'Marta');
    await press('Añadir');

    expect(await screen.findByRole('button', { name: 'Marta' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'erik (tú)' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('explains what the API rejects and keeps the answers', async () => {
    const answers: MockedAnswer[] = [
      { status: 422, body: { message: 'Revisa.', field_errors: { sides: 'Elige quién ganó.' } } },
      {
        status: 422,
        body: { message: 'Revisa.', field_errors: { game_id: 'Elige un juego tuyo.' } },
      },
    ];
    openPage('/matches/new?game=1', {
      'POST /matches': () => answers.shift() ?? { status: 500 },
    });

    await press('Siguiente');
    await press('Luis');
    await press('Siguiente');
    await fillField('Notas', 'Con lluvia');
    await press('Guardar partida');
    expect(await screen.findByText('Elige quién ganó.')).toBeInTheDocument();
    expect(screen.getByLabelText('Notas')).toHaveValue('Con lluvia');

    // The game is in the first step, so it goes back to it.
    await press('Guardar partida');
    expect(await screen.findByText('Elige un juego tuyo.')).toBeInTheDocument();
    expect(screen.getByLabelText('¿A qué jugaron?')).toHaveValue('Azul');
  });

  it('explains a game that does not exist', async () => {
    openPage('/matches/new?game=abc', {
      'GET /games/0': {
        status: 404,
        body: { message: 'No encontramos este juego.', field_errors: {} },
      },
    });

    expect(await screen.findByText('No encontramos este juego.')).toBeInTheDocument();
  });
});

describe('MatchPage', () => {
  it('shows the result and invites a guest, trying again if the email fails', async () => {
    const answers: MockedAnswer[] = [
      { status: 503, body: { message: 'Por ahora no podemos enviar correos.', field_errors: {} } },
      { status: 204 },
    ];
    openPage('/matches/5', {
      'POST /guests/2/email-invitations': () => answers.shift() ?? { status: 500 },
    });

    expect(await screen.findByRole('heading', { name: 'Ganó erik' })).toBeInTheDocument();
    expect(screen.getByText('Puntaje: 61,5')).toBeInTheDocument();
    await press('Invitar a Luis');
    await fillField('Correo', 'luis@example.com');
    await press('Enviar por correo');
    await press('Reenviar');

    expect(
      await screen.findByText('Enviamos la invitación a luis@example.com.'),
    ).toBeInTheDocument();
  });

  it('only lets its creator change it', async () => {
    openPage('/matches/5', {
      'GET /matches/5': {
        body: buildMatch({
          can_edit: false,
          sides: [{ name: null, score: null, is_winner: true, players: [buildPlayer(2, 'Luis')] }],
        }),
      },
    });

    await screen.findByRole('heading', { name: 'Ganó Luis' });
    expect(screen.queryByRole('link', { name: 'Editar' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^(Eliminar|Invitar)/ })).toBeNull();
  });

  it('asks before deleting', async () => {
    const remove = vi.fn<() => MockedAnswer>(() => ({ status: 204 }));
    openPage('/matches/5', { 'DELETE /matches/5': remove });

    await press('Eliminar partida');
    expect(remove).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Eliminar' }),
    );

    expect(await screen.findByRole('heading', { name: 'Aún no hay partidas' })).toBeInTheDocument();
  });
});

describe('EditMatchPage', () => {
  it('keeps what was saved, even someone who can no longer be chosen', async () => {
    const save = vi.fn<(form: unknown) => MockedAnswer>(() => ({ body: buildMatch() }));
    openPage('/matches/5/edit', {
      'GET /match-options/players': {
        body: [buildAvailablePlayer(1, 'erik', { is_current_user: true })],
      },
      'PUT /matches/5': save,
    });

    await press('Siguiente');
    expect(await screen.findByRole('button', { name: 'Luis' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await press('Siguiente');
    await press('Guardar partida');

    await waitFor(() => {
      expect(save.mock.calls[0]?.[0]).toMatchObject({
        played_on: '2026-12-01',
        sides: [
          { player_ids: [1], is_winner: true, score: 61.5 },
          { player_ids: [2], is_winner: false, score: null },
        ],
      });
    });
  });

  it('is not for someone who only played', async () => {
    openPage('/matches/5/edit', { 'GET /matches/5': { body: buildMatch({ can_edit: false }) } });

    expect(
      await screen.findByText('Solo quien registró esta partida puede cambiarla'),
    ).toBeInTheDocument();
  });
});

describe('match lists', () => {
  it('shows the matches of the group in its own section', async () => {
    const list = vi.fn<(body: unknown, parameters: URLSearchParams) => MockedAnswer>(() => ({
      body: {
        matches: [buildMatch({ group: { id: 1, name: 'Los jueves' } })],
        has_more: false,
      },
    }));
    openPage('/groups/1', {
      'GET /groups/1': { body: buildGroup() },
      'GET /groups/1/games': { body: { games: [], has_more: false } },
      'GET /matches': list,
    });

    await press('Partidas');

    expect(await screen.findByText('Ganó erik')).toBeInTheDocument();
    expect(screen.getByText('Jugaron erik y Luis')).toBeInTheDocument();
    expect(list.mock.lastCall?.[1].get('group_id')).toBe('1');
  });

  it('explains when the matches cannot be loaded', async () => {
    openPage('/matches', { 'GET /matches': { status: 500 } });

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument();
  });
});

describe('GuestInvitationPage', () => {
  const PREVIEW = { guest_name: 'Luis', inviter: 'ana', match_count: 1 };

  it('moves the matches to the account', async () => {
    const accept = vi.fn<(form: unknown) => MockedAnswer>(() => ({ status: 204 }));
    openPage(`/guest-invitation#${TOKEN}`, {
      'POST /guest-invitations/preview': { body: PREVIEW },
      'POST /guest-invitations/accept': accept,
    });

    expect(await screen.findByText(/Hay 1 partida a tu nombre/)).toBeInTheDocument();
    await press('Sí, soy yo');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Tus partidas' }),
    ).toBeInTheDocument();
    expect(accept.mock.calls[0]?.[0]).toEqual({ token: TOKEN });
  });

  it('returns with the whole link after logging in', async () => {
    openPage(`/guest-invitation#${TOKEN}`, {
      'GET /auth/me': LOGGED_OUT,
      'POST /auth/login': { body: ERIK },
      'POST /guest-invitations/preview': { body: PREVIEW },
    });

    await userEvent.click(await screen.findByRole('link', { name: 'Ya tengo una cuenta' }));
    await fillField('Correo', ERIK.email);
    await press('Iniciar sesión');

    expect(await screen.findByRole('button', { name: 'Sí, soy yo' })).toBeInTheDocument();
  });

  it.each([
    { path: '/guest-invitation', message: 'Este enlace está incompleto' },
    { path: `/guest-invitation#${TOKEN}`, message: 'Esta invitación ya no sirve.' },
  ])('explains a wrong link: $path', async ({ path, message }) => {
    openPage(path, {
      'POST /guest-invitations/preview': {
        status: 400,
        body: { message: 'Esta invitación ya no sirve.', field_errors: {} },
      },
    });

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});
