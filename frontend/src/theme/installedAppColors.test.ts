import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { darkPalette, lightPalette } from './palettes';

interface Manifest {
  theme_color: string;
  background_color: string;
}

/** These files cannot read the theme, so this keeps their colors equal to it. */
describe('colors outside the theme', () => {
  it('are the same in the manifest', () => {
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8')) as Manifest;

    expect(manifest.theme_color).toBe(lightPalette.primary.main);
    expect(manifest.background_color).toBe(lightPalette.background.default);
  });

  it.each([
    { mode: 'light', color: lightPalette.primary.main },
    { mode: 'dark', color: darkPalette.background.paper },
  ])('are the same in the $mode browser bar', ({ mode, color }) => {
    expect(readFileSync('index.html', 'utf8')).toContain(
      `media="(prefers-color-scheme: ${mode})" content="${color}"`,
    );
  });
});
