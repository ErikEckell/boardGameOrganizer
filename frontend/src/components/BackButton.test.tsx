import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';

import { BackButton } from './BackButton';

function CurrentPath() {
  return <output>{useLocation().pathname}</output>;
}

function renderAt(...paths: string[]) {
  render(
    <MemoryRouter initialEntries={paths} initialIndex={paths.length - 1}>
      <BackButton />
      <CurrentPath />
    </MemoryRouter>,
  );
}

describe('BackButton', () => {
  it.each(['/', '/games', '/matches/new', '/groups', '/profile'])(
    'is not on %s, which is in the navigation',
    (path) => {
      renderAt(path);

      expect(screen.queryByRole('button', { name: 'Volver' })).toBeNull();
    },
  );

  it('returns to the previous page', async () => {
    renderAt('/rankings', '/games/3');

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

    expect(screen.getByRole('status')).toHaveTextContent('/rankings');
  });

  it.each([
    { path: '/games/3', parentPath: '/games' },
    { path: '/groups/1', parentPath: '/groups' },
    { path: '/statistics', parentPath: '/' },
    { path: '/no-existe', parentPath: '/' },
  ])('goes from $path to $parentPath when there is no previous page', async (example) => {
    renderAt(example.path);

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }));

    expect(screen.getByRole('status')).toHaveTextContent(example.parentPath);
  });
});
