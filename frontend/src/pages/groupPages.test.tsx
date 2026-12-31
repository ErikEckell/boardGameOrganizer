import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { buildGroup, buildGroupGame } from '../test/buildGroup';
import { fillField } from '../test/fillField';
import { ERIK, LOGGED_OUT, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const INVITE_CODE = 'abc123';

function openPage(path: string, routes: MockedRoutes = {}) {
  const api = mockApi({
    'GET /auth/me': { body: ERIK },
    'GET /groups': { body: [] },
    'GET /groups/1': { body: buildGroup() },
    'GET /groups/1/games': { body: { games: [], has_more: false } },
    'POST /groups/1/invite-link': {
      body: { code: INVITE_CODE, expires_at: '2027-01-07T00:00:00Z' },
    },
    ...routes,
  });
  renderWithProviders(<AppRoutes />, path);
  return api;
}

function findPageTitle(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

beforeEach(() => {
  // Clipboard access is different in each browser, so tests choose how it behaves.
  userEvent.setup();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('GroupsPage', () => {
  it('creates the first group and opens it', async () => {
    openPage('/groups', { 'POST /groups': { status: 201, body: buildGroup() } });

    await userEvent.click(await screen.findByRole('button', { name: 'Crear grupo' }));
    await fillField('Nombre del grupo', 'Los jueves');
    const dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Crear grupo' }));

    expect(await findPageTitle('Los jueves')).toBeInTheDocument();
  });

  it('explains an invalid name without closing the form', async () => {
    openPage('/groups', {
      'POST /groups': {
        status: 422,
        body: { message: 'Revisa.', field_errors: { name: 'Escribe el nombre del grupo.' } },
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Crear' }));
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Crear grupo' }),
    );

    expect(await screen.findByText('Escribe el nombre del grupo.')).toBeInTheDocument();
  });
});

describe('GroupPage', () => {
  it('shows each game once with everyone who has it', async () => {
    openPage('/groups/1', {
      'GET /groups/1/games': {
        body: { games: [buildGroupGame({ owners: ['ana', 'erik'] })], has_more: false },
      },
    });

    expect(await screen.findByText('Lo tienen ana y erik')).toBeInTheDocument();
  });

  it('tells in the wishlist that someone already has the game', async () => {
    openPage('/groups/1?view=wishlist', {
      'GET /groups/1/games': {
        body: {
          games: [buildGroupGame({ owners: ['ana'], wishers: ['erik'] })],
          has_more: false,
        },
      },
    });

    expect(await screen.findByText('Lo tiene ana')).toBeInTheDocument();
    expect(screen.getByText('Lo quiere erik')).toBeInTheDocument();
  });

  it('asks before removing someone', async () => {
    const removeMember = vi.fn<() => MockedAnswer>(() => ({ status: 204 }));
    openPage('/groups/1?view=people', { 'DELETE /groups/1/members/2': removeMember });

    await userEvent.click(await screen.findByRole('button', { name: 'Quitar a ana' }));
    expect(removeMember).not.toHaveBeenCalled();
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Quitar' }),
    );

    await waitFor(() => {
      expect(removeMember).toHaveBeenCalledOnce();
    });
  });

  it('lets a member leave, but not manage the group', async () => {
    openPage('/groups/1?view=people', {
      'GET /groups/1': {
        body: buildGroup({
          role: 'member',
          members: [
            { user_id: 2, username: 'ana', role: 'owner' },
            { user_id: 1, username: 'erik', role: 'member' },
          ],
        }),
      },
      'DELETE /groups/1/members/1': { status: 204 },
    });

    const leaveButton = await screen.findByRole('button', { name: 'Salir del grupo' });
    expect(screen.queryByRole('button', { name: /^(Quitar|Eliminar|Cambiar)/ })).toBeNull();
    await userEvent.click(leaveButton);
    await userEvent.click(
      within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Salir' }),
    );

    expect(await findPageTitle('Tus grupos')).toBeInTheDocument();
  });

  it('keeps the confirmation open when it fails', async () => {
    openPage('/groups/1?view=people', { 'DELETE /groups/1': { status: 500 } });

    await userEvent.click(await screen.findByRole('button', { name: 'Eliminar el grupo' }));
    const dialog = screen.getByRole('alertdialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Eliminar' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Algo salió mal.');
  });

  it('explains a group that does not exist', async () => {
    openPage('/groups/1', {
      'GET /groups/1': {
        status: 404,
        body: { message: 'No encontramos este grupo.', field_errors: {} },
      },
    });

    expect(await screen.findByText('No encontramos este grupo.')).toBeInTheDocument();
  });
});

describe('InviteDialog', () => {
  async function openDialog(routes: MockedRoutes = {}) {
    openPage('/groups/1', routes);
    await userEvent.click(await screen.findByRole('button', { name: 'Invitar' }));
    await screen.findByDisplayValue(`${window.location.origin}/join/${INVITE_CODE}`);
  }

  it.each([
    { copy: () => Promise.resolve(), message: 'Enlace copiado.' },
    {
      copy: () => Promise.reject(new Error('Not allowed')),
      message: 'Selecciona el enlace y cópialo a mano.',
    },
  ])('says "$message" after copying the link', async ({ copy, message }) => {
    vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(copy);
    await openDialog();

    await userEvent.click(screen.getByRole('button', { name: 'Copiar enlace' }));

    expect(await screen.findByText(message)).toBeInTheDocument();
  });

  it('sends the invitation again when the email fails', async () => {
    const answers: MockedAnswer[] = [
      { status: 503, body: { message: 'Por ahora no podemos enviar correos.', field_errors: {} } },
      { status: 204 },
    ];
    await openDialog({
      'POST /groups/1/email-invitations': () => answers.shift() ?? { status: 500 },
    });

    await fillField('Correo', 'luis@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Enviar por correo' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Reenviar' }));

    expect(
      await screen.findByText('Enviamos la invitación a luis@example.com.'),
    ).toBeInTheDocument();
  });
});

describe('JoinGroupPage', () => {
  const INVITE = { group_name: 'Los jueves', member_count: 2, group_id: null };

  it('joins the group', async () => {
    openPage(`/join/${INVITE_CODE}`, {
      [`GET /group-invites/${INVITE_CODE}`]: { body: INVITE },
      [`POST /group-invites/${INVITE_CODE}/join`]: { body: buildGroup() },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Unirme' }));

    expect(await findPageTitle('Los jueves')).toBeInTheDocument();
  });

  it('returns to the invitation after logging in', async () => {
    openPage(`/join/${INVITE_CODE}`, {
      'GET /auth/me': LOGGED_OUT,
      'POST /auth/login': { body: ERIK },
      [`GET /group-invites/${INVITE_CODE}`]: { body: INVITE },
    });

    await userEvent.click(await screen.findByRole('link', { name: 'Ya tengo una cuenta' }));
    await fillField('Correo', ERIK.email);
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('button', { name: 'Unirme' })).toBeInTheDocument();
  });

  it('opens the group for someone who already belongs to it', async () => {
    openPage(`/join/${INVITE_CODE}`, {
      [`GET /group-invites/${INVITE_CODE}`]: { body: { ...INVITE, group_id: 1 } },
    });

    expect(await screen.findByRole('link', { name: 'Abrir el grupo' })).toHaveAttribute(
      'href',
      '/groups/1',
    );
  });

  it('explains an invitation that no longer works', async () => {
    openPage(`/join/${INVITE_CODE}`, {
      [`GET /group-invites/${INVITE_CODE}`]: {
        status: 404,
        body: { message: 'Esta invitación ya no sirve.', field_errors: {} },
      },
    });

    expect(await screen.findByText('Esta invitación ya no sirve.')).toBeInTheDocument();
  });
});

describe('SuggestionsPage', () => {
  it('uses the conditions and the games of the group', async () => {
    const suggest = vi.fn<(body: unknown, parameters: URLSearchParams) => MockedAnswer>(() => ({
      body: [buildGroupGame({ owners: ['ana'] })],
    }));
    openPage('/what-to-play?group=1', {
      'GET /groups': { body: [buildGroup()] },
      'GET /game-suggestions': suggest,
    });

    await fillField('¿Cuántos son?', '4');
    await fillField('Minutos que tienen', '0');
    await userEvent.click(screen.getByRole('combobox', { name: 'Cómo se juega' }));
    await userEvent.click(screen.getByRole('option', { name: 'Cooperativo' }));
    await userEvent.click(screen.getByRole('combobox', { name: 'Dificultad' }));
    await userEvent.click(screen.getByRole('option', { name: 'Fácil' }));

    await waitFor(() => {
      expect(suggest.mock.lastCall?.[1].toString()).toBe(
        'group_id=1&players=4&mode=cooperative&difficulty=easy',
      );
    });
    expect(
      screen.getByText('También aparecen los juegos sin dificultad conocida.'),
    ).toBeInTheDocument();
  });

  it('chooses another game each time', async () => {
    openPage('/what-to-play', {
      'GET /game-suggestions': {
        body: [buildGroupGame(), buildGroupGame({ id: 2, name: 'Scythe' })],
      },
    });
    const chooseButton = await screen.findByRole('button', { name: 'Elegir uno al azar' });

    const chosenNames: (string | null | undefined)[] = [];
    for (let attempt = 0; attempt < 2; attempt += 1) {
      await userEvent.click(chooseButton);
      const section = screen.getByRole('heading', { name: 'Hoy toca' }).closest('section');
      chosenNames.push(section?.querySelector('a')?.getAttribute('href'));
    }

    expect(new Set(chosenNames).size).toBe(2);
  });

  it('explains that no game fits', async () => {
    openPage('/what-to-play', { 'GET /game-suggestions': { body: [] } });

    expect(await screen.findByRole('heading', { name: 'Ningún juego encaja' })).toBeInTheDocument();
  });
});
