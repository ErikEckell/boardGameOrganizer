import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { simulateScreenWidth } from '../test/screenWidth';
import { AppNavigation } from './AppNavigation';

const DESTINATION_NAMES = ['Inicio', 'Juegos', 'Registrar partida', 'Grupos', 'Perfil'];
const SIDEBAR_BREAKPOINT_PIXELS = 900;

function renderNavigation(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppNavigation />
    </MemoryRouter>,
  );
  return within(screen.getByRole('navigation', { name: 'Navegación principal' }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe.each([
  { screenName: 'phone', width: 390 },
  { screenName: 'desktop', width: 1280 },
])('AppNavigation on a $screenName', ({ width }) => {
  it('offers the five destinations in order', () => {
    simulateScreenWidth(width);
    const navigation = renderNavigation('/');

    const linkNames = navigation
      .getAllByRole('link')
      .map((link) => link.getAttribute('aria-label') ?? link.textContent);

    expect(linkNames).toEqual(DESTINATION_NAMES);
  });

  it('marks only the current section, also on its detail pages', () => {
    simulateScreenWidth(width);
    const navigation = renderNavigation('/games/12');

    expect(navigation.getAllByRole('link', { current: 'page' })).toEqual([
      navigation.getByRole('link', { name: 'Juegos' }),
    ]);
  });

  it('marks nothing on an unknown page', () => {
    simulateScreenWidth(width);
    const navigation = renderNavigation('/no-existe');

    expect(navigation.queryByRole('link', { current: 'page' })).toBeNull();
  });

  it('moves the mark when another section is opened, even if it is pressed twice', async () => {
    simulateScreenWidth(width);
    const navigation = renderNavigation('/');

    await userEvent.dblClick(navigation.getByRole('link', { name: 'Grupos' }));

    expect(navigation.getAllByRole('link', { current: 'page' })).toEqual([
      navigation.getByRole('link', { name: 'Grupos' }),
    ]);
  });
});

describe('AppNavigation breakpoint', () => {
  it.each([
    { width: SIDEBAR_BREAKPOINT_PIXELS - 1, visibleText: 'Registrar' },
    { width: SIDEBAR_BREAKPOINT_PIXELS, visibleText: 'Registrar partida' },
  ])('shows "$visibleText" at $width px', ({ width, visibleText }) => {
    simulateScreenWidth(width);
    const navigation = renderNavigation('/');

    expect(navigation.getByText(visibleText)).toBeInTheDocument();
  });
});
