import { createTheme } from '@mui/material/styles';

import { COLOR_SCHEME_ATTRIBUTE } from './initialColorScheme';
import { darkPalette, lightPalette } from './palettes';

const MINIMUM_TOUCH_TARGET_PIXELS = 44;
/** A bit more than the header and the bottom bar, which stay over the content. */
const FIXED_BAR_PIXELS = 72;

const DISPLAY_TEXT = {
  fontFamily: '"Gabarito Variable", system-ui, sans-serif',
  fontWeight: 800,
  letterSpacing: '-0.02em',
  textWrap: 'balance',
} as const;

export const appTheme = createTheme({
  cssVariables: { colorSchemeSelector: COLOR_SCHEME_ATTRIBUTE },
  colorSchemes: {
    light: { palette: lightPalette },
    dark: { palette: darkPalette },
  },
  shape: { borderRadius: 12 },
  typography: {
    // Only the pages to get in use these big titles, and they load this font.
    h1: { ...DISPLAY_TEXT, fontSize: 'clamp(2.75rem, 5vw, 4.75rem)', lineHeight: 0.98 },
    h2: { ...DISPLAY_TEXT, fontSize: '2rem', lineHeight: 1.1 },
    h3: { ...DISPLAY_TEXT, fontSize: '2.25rem', lineHeight: 1.1 },
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // What gets the focus with the keyboard never ends up behind those bars.
        html: { scrollPaddingTop: FIXED_BAR_PIXELS, scrollPaddingBottom: FIXED_BAR_PIXELS },
        // Edge adds its own button to show the password, and the field already has one.
        'input::-ms-reveal': { display: 'none' },
      },
    },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: MINIMUM_TOUCH_TARGET_PIXELS } },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minHeight: MINIMUM_TOUCH_TARGET_PIXELS, minWidth: MINIMUM_TOUCH_TARGET_PIXELS },
      },
    },
    MuiBottomNavigationAction: {
      styleOverrides: {
        // Five actions must fit on a 320 px screen, and pastel text is hard to read on white.
        root: ({ theme }) => ({
          minWidth: 0,
          paddingInline: 0,
          '&.Mui-selected': { color: theme.vars.palette.secondary.main },
        }),
      },
    },
    // The label of a focused field uses this color, and pastel text is hard to read on white.
    MuiTextField: { defaultProps: { color: 'secondary' } },
    MuiLink: { defaultProps: { color: 'secondary' } },
  },
});
