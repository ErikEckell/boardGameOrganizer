import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fillField } from '../test/fillField';
import { ERIK, LOGGED_OUT, mockApi } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';
import { AppRoutes } from './AppRoutes';

afterEach(() => {
  vi.unstubAllGlobals();
});

function findPageTitle(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

async function logIn() {
  await fillField('Correo', ERIK.email);
  await fillField('Contraseña', 'correct-horse');
  await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
}

describe('SessionRoutes', () => {
  it.each(['/', '/games', '/games/1', '/profile', '/groups', '/matches/new', '/no-existe'])(
    'only shows the way in when someone without a session opens %s',
    async (path) => {
      mockApi({ 'GET /auth/me': LOGGED_OUT });
      renderWithProviders(<AppRoutes />, path);

      expect(await findPageTitle('Iniciar sesión')).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).toBeNull();
    },
  );

  it('returns to the private page after logging in', async () => {
    mockApi({ 'GET /auth/me': LOGGED_OUT, 'POST /auth/login': { body: ERIK } });
    renderWithProviders(<AppRoutes />, '/groups');
    await findPageTitle('Iniciar sesión');

    await logIn();

    expect(await findPageTitle('Tus grupos')).toBeInTheDocument();
  });

  it.each(['/login', '/register', '/forgot-password'])(
    'skips %s when there is a session',
    async (path) => {
      mockApi({ 'GET /auth/me': { body: ERIK } });
      renderWithProviders(<AppRoutes />, path);

      expect(await findPageTitle('Meeplario')).toBeInTheDocument();
    },
  );

  it('lets the person retry instead of asking to log in when the server fails', async () => {
    const { routes } = mockApi({ 'GET /auth/me': { status: 503 } });
    renderWithProviders(<AppRoutes />, '/profile');
    const retryButton = await screen.findByRole('button', { name: 'Reintentar' });

    routes['GET /auth/me'] = { body: ERIK };
    await userEvent.click(retryButton);

    expect(await findPageTitle('Tu perfil')).toBeInTheDocument();
  });

  it('leaves private pages after logging out', async () => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'POST /auth/logout': { status: 204 } });
    renderWithProviders(<AppRoutes />, '/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(await findPageTitle('Iniciar sesión')).toBeInTheDocument();
  });

  it('asks to log in when the session ends while saving', async () => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'PATCH /auth/me': LOGGED_OUT });
    renderWithProviders(<AppRoutes />, '/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }));

    expect(await findPageTitle('Iniciar sesión')).toBeInTheDocument();
  });
});
