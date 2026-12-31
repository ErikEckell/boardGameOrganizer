import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRoutes } from '../routes/AppRoutes';
import { fillField } from '../test/fillField';
import { ERIK, LOGGED_OUT, mockApi, type MockedAnswer, type MockedRoutes } from '../test/mockApi';
import { renderWithProviders } from '../test/renderWithProviders';

const INVALID_FORM_MESSAGE = 'Revisa los campos marcados.';

function openPage(path: string, routes: MockedRoutes = {}) {
  const api = mockApi({
    'GET /auth/me': LOGGED_OUT,
    'GET /auth/username-availability': { body: { is_available: true } },
    ...routes,
  });
  renderWithProviders(<AppRoutes />, path);
  return api;
}

function findPageTitle(name: string) {
  return screen.findByRole('heading', { level: 1, name });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('RegisterPage', () => {
  it('creates the account and goes home', async () => {
    const receiveForm = vi.fn<(form: unknown) => MockedAnswer>(() => ({ status: 201, body: ERIK }));
    openPage('/register', { 'POST /auth/register': receiveForm });

    await fillField('Nombre de usuario', 'erik');
    await fillField('Correo', ERIK.email);
    await fillField('Contraseña', 'correct-horse');
    await userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

    expect(await screen.findByRole('heading', { name: 'Hola, erik' })).toBeInTheDocument();
    expect(receiveForm.mock.calls[0]?.[0]).toEqual({
      username: 'erik',
      email: ERIK.email,
      password: 'correct-horse',
    });
  });

  it('shows each error in its field until that field is corrected', async () => {
    openPage('/register', {
      'POST /auth/register': {
        status: 422,
        body: {
          message: INVALID_FORM_MESSAGE,
          field_errors: { email: 'Ya hay una cuenta con ese correo.', password: 'Muy corta.' },
        },
      },
    });

    await userEvent.click(await screen.findByRole('button', { name: 'Crear cuenta' }));
    expect(await screen.findByLabelText('Correo')).toHaveAccessibleDescription(
      'Ya hay una cuenta con ese correo.',
    );
    await fillField('Correo', 'a');

    expect(screen.getByLabelText('Correo')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription('Muy corta.');
  });

  it.each([
    { answer: { body: { is_available: true } }, message: 'Está disponible.' },
    {
      answer: { body: { is_available: false } },
      message: 'Ese nombre de usuario ya está en uso.',
    },
    {
      answer: {
        status: 422,
        body: { message: INVALID_FORM_MESSAGE, field_errors: { username: 'Usa solo letras.' } },
      },
      message: 'Usa solo letras.',
    },
  ])('says "$message" while the username is typed', async ({ answer, message }) => {
    openPage('/register', { 'GET /auth/username-availability': answer });

    await fillField('Nombre de usuario', 'erik');

    expect(await screen.findByText(message)).toBeInTheDocument();
  });
});

describe('LoginPage', () => {
  it('explains wrong credentials and keeps what was typed', async () => {
    openPage('/login', {
      'POST /auth/login': {
        status: 401,
        body: { message: 'El correo o la contraseña no son correctos.', field_errors: {} },
      },
    });

    await fillField('Correo', ERIK.email);
    await userEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El correo o la contraseña no son correctos.',
    );
    expect(screen.getByLabelText('Correo')).toHaveValue(ERIK.email);
  });

  it('shows and hides the password', async () => {
    openPage('/login');
    const passwordField = await screen.findByLabelText('Contraseña');
    expect(passwordField).toHaveAttribute('type', 'password');

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar contraseña' }));
    expect(passwordField).toHaveAttribute('type', 'text');

    await userEvent.click(screen.getByRole('button', { name: 'Ocultar contraseña' }));
    expect(passwordField).toHaveAttribute('type', 'password');
  });

  it('explains that there is no connection', async () => {
    const { fetchMock } = openPage('/login');
    const loginButton = await screen.findByRole('button', { name: 'Iniciar sesión' });
    fetchMock.mockRejectedValue(new TypeError('Offline'));

    await userEvent.click(loginButton);

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos.');
  });
});

describe('password recovery', () => {
  it('confirms the request without saying whether the account exists', async () => {
    openPage('/forgot-password', { 'POST /auth/password-reset-requests': { status: 202 } });

    await fillField('Correo', ERIK.email);
    await userEvent.click(screen.getByRole('button', { name: 'Enviar enlace' }));

    expect(await screen.findByRole('heading', { name: 'Revisa tu correo' })).toBeInTheDocument();
    expect(screen.getByText(/^Si hay una cuenta con ese correo/)).toBeInTheDocument();
  });

  it('saves the new password with the token of the link and goes home', async () => {
    const receiveForm = vi.fn<(form: unknown) => MockedAnswer>(() => ({ body: ERIK }));
    openPage('/reset-password#secret-token', { 'POST /auth/password-resets': receiveForm });

    await fillField('Nueva contraseña', 'a-new-password');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await findPageTitle('Meeplario')).toBeInTheDocument();
    expect(receiveForm.mock.calls[0]?.[0]).toEqual({
      token: 'secret-token',
      password: 'a-new-password',
    });
  });

  it('offers another link when this one no longer works', async () => {
    openPage('/reset-password#old-token', {
      'POST /auth/password-resets': {
        status: 400,
        body: { message: 'Este enlace ya no sirve. Pide uno nuevo.', field_errors: {} },
      },
    });

    await userEvent.click(screen.getByRole('button', { name: 'Guardar contraseña' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Este enlace ya no sirve.');
    expect(screen.getByRole('link', { name: 'Pedir otro enlace' })).toBeInTheDocument();
  });

  it('explains a link without its token', () => {
    openPage('/reset-password');

    expect(
      screen.getByRole('heading', { name: 'Este enlace está incompleto' }),
    ).toBeInTheDocument();
  });
});

describe('ProfilePage', () => {
  it('changes the username', async () => {
    openPage('/profile', {
      'GET /auth/me': { body: ERIK },
      'PATCH /auth/me': { body: { ...ERIK, username: 'Erik.E' } },
    });

    await fillField('Nombre de usuario', 'Erik.E');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Guardamos tu nombre de usuario.')).toBeInTheDocument();
  });

  it('does not say that your own username is taken', async () => {
    const { fetchMock } = openPage('/profile', { 'GET /auth/me': { body: ERIK } });
    await screen.findByLabelText('Nombre de usuario');

    await waitFor(() => {
      expect(screen.getByLabelText('Nombre de usuario')).toHaveValue('erik');
    });
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringContaining('username-availability'),
      expect.anything(),
    );
  });
});
