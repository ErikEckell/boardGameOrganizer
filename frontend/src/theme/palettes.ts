import type { PaletteOptions } from '@mui/material/styles';

const PASTEL_PINK = '#F4B6C8';
/** For the button under the mouse. MUI would choose one too dark to read its text. */
const STRONG_PASTEL_PINK = '#EC9DB4';
const DEEP_PINK = '#A8436A';
const DARK_PLUM = '#4A2533';
const WHITE = '#FFFFFF';

/** `primary` fills large areas. `secondary` is for links, icons and text, where pastel is hard to read. */
export const lightPalette = {
  primary: { main: PASTEL_PINK, dark: STRONG_PASTEL_PINK, contrastText: DARK_PLUM },
  secondary: { main: DEEP_PINK, contrastText: WHITE },
  background: { default: WHITE, paper: '#FFF7F9' },
  text: { primary: '#2E1F25', secondary: '#6B545C' },
} satisfies PaletteOptions;

export const darkPalette = {
  primary: { main: PASTEL_PINK, dark: STRONG_PASTEL_PINK, contrastText: DARK_PLUM },
  secondary: { main: PASTEL_PINK, dark: STRONG_PASTEL_PINK, contrastText: DARK_PLUM },
  background: { default: '#1E1A1C', paper: '#2A2427' },
  text: { primary: '#F5ECEF', secondary: '#CDBBC1' },
} satisfies PaletteOptions;
