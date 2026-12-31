import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider } from '@mui/material/styles';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router';

import { createQueryClient } from './api/queryClient';
import { AppRoutes } from './routes/AppRoutes';
import { appTheme } from './theme/appTheme';
import { COLOR_MODE_STORAGE_KEY } from './theme/initialColorScheme';

const queryClient = createQueryClient();

export function App() {
  return (
    <ThemeProvider theme={appTheme} defaultMode="system" modeStorageKey={COLOR_MODE_STORAGE_KEY}>
      <CssBaseline enableColorScheme />
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
