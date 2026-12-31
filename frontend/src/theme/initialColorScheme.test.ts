import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  applyInitialColorScheme,
  COLOR_MODE_STORAGE_KEY,
  COLOR_SCHEME_ATTRIBUTE,
} from './initialColorScheme';

function simulateDevice({ prefersDark }: { prefersDark: boolean }) {
  vi.stubGlobal('matchMedia', () => ({ matches: prefersDark }));
}

function readAppliedScheme() {
  return document.documentElement.getAttribute(COLOR_SCHEME_ATTRIBUTE);
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  document.documentElement.removeAttribute(COLOR_SCHEME_ATTRIBUTE);
});

describe('applyInitialColorScheme', () => {
  it.each([
    { storedMode: null, prefersDark: true, expectedScheme: 'dark' },
    { storedMode: null, prefersDark: false, expectedScheme: 'light' },
    { storedMode: 'system', prefersDark: true, expectedScheme: 'dark' },
    { storedMode: 'light', prefersDark: true, expectedScheme: 'light' },
    { storedMode: 'dark', prefersDark: false, expectedScheme: 'dark' },
    { storedMode: 'unknown', prefersDark: true, expectedScheme: 'dark' },
    { storedMode: '', prefersDark: false, expectedScheme: 'light' },
  ])(
    'uses $expectedScheme when the choice is $storedMode and the device prefers dark: $prefersDark',
    ({ storedMode, prefersDark, expectedScheme }) => {
      simulateDevice({ prefersDark });
      if (storedMode !== null) {
        localStorage.setItem(COLOR_MODE_STORAGE_KEY, storedMode);
      }

      applyInitialColorScheme();

      expect(readAppliedScheme()).toBe(expectedScheme);
    },
  );

  it('follows the device when the browser blocks storage', () => {
    simulateDevice({ prefersDark: true });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    applyInitialColorScheme();

    expect(readAppliedScheme()).toBe('dark');
  });
});
