import Box from '@mui/material/Box';
import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';

import { AppNavigation } from '../components/AppNavigation';
import { LoadingIndicator } from '../components/LoadingIndicator';
import { PageErrorBoundary } from '../components/PageErrorBoundary';

/** On phones the navigation comes after the content, and on wide screens it sits beside it. */
export function AppLayout() {
  const { pathname } = useLocation();

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row-reverse' },
        minHeight: '100dvh',
      }}
    >
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <PageErrorBoundary key={pathname}>
          <Suspense fallback={<LoadingIndicator label="Cargando la página" />}>
            <Outlet />
          </Suspense>
        </PageErrorBoundary>
      </Box>
      <AppNavigation />
    </Box>
  );
}
