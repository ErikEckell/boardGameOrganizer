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
