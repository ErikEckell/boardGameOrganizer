import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { BrowserRouter } from 'react-router';

import { AppRoutes } from './routes/AppRoutes';
import { appTheme } from './theme/appTheme';
import { COLOR_MODE_STORAGE_KEY } from './theme/initialColorScheme';

export function App() {
  return (
    <ThemeProvider theme={appTheme} defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY}>
      <CssBaseline enableColorScheme />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </ThemeProvider>
  );
}
