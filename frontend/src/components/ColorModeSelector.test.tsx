import { ThemeProvider } from '@mui/material/styles';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { simulateScreenWidth } from '../test/screenWidth';
import { appTheme } from '../theme/appTheme';
import { COLOR_MODE_STORAGE_KEY } from '../theme/initialColorScheme';
import { ColorModeSelector } from './ColorModeSelector';

beforeEach(() => {
  simulateScreenWidth(390);
  render(
    <ThemeProvider theme={appTheme} defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY}>
      <ColorModeSelector />
    </ThemeProvider>,
  );
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe('ColorModeSelector', () => {
  it('follows the device until another option is chosen', () => {
    expect(screen.getByRole('button', { name: 'Automático' })).toBePressed();
  });

  it('keeps the choice, even when it is pressed twice', async () => {
    const darkOption = screen.getByRole('button', { name: 'Oscuro' });

    await userEvent.click(darkOption);
    await userEvent.click(darkOption);

    expect(darkOption).toBePressed();
    expect(localStorage.getItem(COLOR_MODE_STORAGE_KEY)).toBe('dark');
  });
});
