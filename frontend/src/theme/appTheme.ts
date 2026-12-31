import { createTheme } from '@mui/material/styles';

import { darkPalette, lightPalette } from './palettes';

const MINIMUM_TOUCH_TARGET_PIXELS = 44;

export const appTheme = createTheme({
  cssVariables: { colorSchemeSelector: 'data-color-scheme' },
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
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { minHeight: MINIMUM_TOUCH_TARGET_PIXELS } },
    },
    MuiIconButton: {
      styleOverrides: {
        root: { minHeight: MINIMUM_TOUCH_TARGET_PIXELS, minWidth: MINIMUM_TOUCH_TARGET_PIXELS },
      },
    },
    MuiLink: { defaultProps: { color: 'secondary' } },
  },
});
