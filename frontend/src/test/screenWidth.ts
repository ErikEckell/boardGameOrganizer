import { vi } from 'vitest';

const MINIMUM_WIDTH_PATTERN = /min-width:\s*(\d+(?:\.\d+)?)px/;

/** jsdom has no screen, so this answers `min-width` media queries as a screen of this width would. */
export function simulateScreenWidth(widthInPixels: number) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: widthInPixels >= Number(MINIMUM_WIDTH_PATTERN.exec(query)?.[1] ?? Infinity),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
}
