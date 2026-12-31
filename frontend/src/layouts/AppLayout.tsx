import Box from '@mui/material/Box';

import { AppNavigation } from '../components/AppNavigation';
import { PageLoader } from './PageLoader';

/** On phones the navigation comes after the content, and on wide screens it sits beside it. */
export function AppLayout() {
  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row-reverse' },
        minHeight: '100dvh',
      }}
    >
      <Box sx={{ flexGrow: 1, minWidth: 0 }}>
        <PageLoader />
      </Box>
      <AppNavigation />
    </Box>
  );
}
