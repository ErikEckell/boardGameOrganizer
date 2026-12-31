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
  it('shows the cover of the app when someone without a session opens it', async () => {
    mockApi({ 'GET /auth/me': LOGGED_OUT });
    renderWithProviders(<AppRoutes />, '/');

    expect(await findPageTitle('Meeplario')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Crear cuenta' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it.each(['Crear cuenta', 'Iniciar sesión'])(
    'goes from the cover to "%s", and back with the name of the app',
    async (name) => {
      mockApi({ 'GET /auth/me': LOGGED_OUT });
      renderWithProviders(<AppRoutes />, '/');

      await userEvent.click(await screen.findByRole('link', { name }));
      expect(await findPageTitle(name)).toBeInTheDocument();
      await userEvent.click(screen.getByRole('link', { name: 'Meeplario' }));

      expect(await findPageTitle('Meeplario')).toHaveFocus();
    },
  );

  it('opens the home page after logging in from the cover', async () => {
    mockApi({ 'GET /auth/me': LOGGED_OUT, 'POST /auth/login': { body: ERIK } });
    renderWithProviders(<AppRoutes />, '/');
    await userEvent.click(await screen.findByRole('link', { name: 'Iniciar sesión' }));

    await logIn();

    expect(await screen.findByRole('heading', { name: 'Hola, erik' })).toBeInTheDocument();
  });

  it.each(['/games', '/games/1', '/profile', '/groups', '/matches/new', '/no-existe'])(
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
      expect(screen.getByRole('navigation')).toBeInTheDocument();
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

  it('shows the cover after logging out, and the next person starts at home', async () => {
    mockApi({
      'GET /auth/me': { body: ERIK },
      'POST /auth/logout': { status: 204 },
      'POST /auth/login': { body: ERIK },
    });
    renderWithProviders(<AppRoutes />, '/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar sesión' }));

    expect(await findPageTitle('Meeplario')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Iniciar sesión' }));
    await logIn();
    expect(await screen.findByRole('heading', { name: 'Hola, erik' })).toBeInTheDocument();
  });

  it('asks to log in when the session ends while saving', async () => {
    mockApi({ 'GET /auth/me': { body: ERIK }, 'PATCH /auth/me': LOGGED_OUT });
    renderWithProviders(<AppRoutes />, '/profile');

    await userEvent.click(await screen.findByRole('button', { name: 'Guardar cambios' }));

    expect(await findPageTitle('Iniciar sesión')).toBeInTheDocument();
  });
});
