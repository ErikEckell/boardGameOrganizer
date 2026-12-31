import { createTheme } from '@mui/material/styles';

import { COLOR_SCHEME_ATTRIBUTE } from './initialColorScheme';
import { darkPalette, lightPalette } from './palettes';

const MINIMUM_TOUCH_TARGET_PIXELS = 44;
/** A bit more than the header and the bottom bar, which stay over the content. */
const FIXED_BAR_PIXELS = 72;

export const appTheme = createTheme({
  cssVariables: { colorSchemeSelector: COLOR_SCHEME_ATTRIBUTE },
  colorSchemes: {
    light: { palette: lightPalette },
    dark: { palette: darkPalette },
  },
  shape: { borderRadius: 12 },
  typography: {
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // What gets the focus with the keyboard never ends up behind those bars.
        html: { scrollPaddingTop: FIXED_BAR_PIXELS, scrollPaddingBottom: FIXED_BAR_PIXELS },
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
