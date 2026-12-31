import { createTheme, getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';

import { darkPalette, lightPalette } from './palettes';

const MINIMUM_READABLE_CONTRAST = 4.5;

describe.each([
  { paletteName: 'light', palette: lightPalette },
  { paletteName: 'dark', palette: darkPalette },
])('$paletteName palette', ({ palette }) => {
  const { background, primary, secondary, text } = palette;

  it.each([
    { pair: 'text on the page', foreground: text.primary, surface: background.default },
    { pair: 'text on a card', foreground: text.primary, surface: background.paper },
    { pair: 'muted text on the page', foreground: text.secondary, surface: background.default },
    { pair: 'muted text on a card', foreground: text.secondary, surface: background.paper },
    { pair: 'text on a main button', foreground: primary.contrastText, surface: primary.main },
    {
      pair: 'text on a main button under the mouse',
      foreground: primary.contrastText,
      surface: createTheme({ palette }).palette.primary.dark,
    },
    { pair: 'text on an accent', foreground: secondary.contrastText, surface: secondary.main },
    { pair: 'links on the page', foreground: secondary.main, surface: background.default },
    { pair: 'links on a card', foreground: secondary.main, surface: background.paper },
  ])('keeps $pair readable', ({ foreground, surface }) => {
    expect(getContrastRatio(foreground, surface)).toBeGreaterThanOrEqual(MINIMUM_READABLE_CONTRAST);
  });
});
