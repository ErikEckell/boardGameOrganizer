import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';

import { AppRoutes } from './AppRoutes';

function renderRoute(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );
}

describe('AppRoutes', () => {
  it('shows the home page', () => {
    renderRoute('/');

    expect(screen.getByRole('heading', { name: 'Mis juegos de mesa' })).toBeInTheDocument();
  });

  it.each([
    { linkName: 'Juegos', heading: 'Tus juegos' },
    { linkName: 'Registrar partida', heading: 'Registrar partida' },
    { linkName: 'Grupos', heading: 'Tus grupos' },
    { linkName: 'Perfil', heading: 'Tu perfil' },
    { linkName: 'Inicio', heading: 'Mis juegos de mesa' },
  ])('opens $heading from the navigation', async ({ linkName, heading }) => {
    renderRoute('/no-existe');

    await userEvent.click(screen.getByRole('link', { name: linkName }));

    expect(screen.getByRole('heading', { name: heading })).toBeInTheDocument();
  });

  it.each(['/no-existe', '/groups/3/otra', '/%20'])('explains that %s does not exist', (path) => {
    renderRoute(path);

    expect(screen.getByRole('heading', { name: 'No encontramos esta página' })).toBeInTheDocument();
  });

  it('goes back home from an unknown page', async () => {
    renderRoute('/no-existe');

    await userEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }));

    expect(screen.getByRole('heading', { name: 'Mis juegos de mesa' })).toBeInTheDocument();
  });
});
