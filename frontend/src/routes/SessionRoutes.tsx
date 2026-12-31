import Box from '@mui/material/Box';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router';

import { HAS_LOGGED_OUT_QUERY_KEY } from '../api/queryClient';
import { MeepleIcon } from '../components/MeepleIcon';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { WelcomePage } from '../pages/WelcomePage';
import { readReturnPath } from './returnPath';

interface SessionRoutesProps {
  audience: 'members' | 'guests';
}

/**
 * Without a session, home is the cover of the app and any other page asks to log in, to return to
 * it later. With a session, the pages to get in are skipped.
 */
export function SessionRoutes({ audience }: SessionRoutesProps) {
  const location = useLocation();
  const queryClient = useQueryClient();
  const currentUserQuery = useCurrentUser();

  if (currentUserQuery.data === undefined) {
    return (
      <Box
        component="main"
        sx={{ minHeight: '100dvh', display: 'grid', placeContent: 'center', padding: 3 }}
      >
        <title>{APP_NAME}</title>
        <MeepleIcon color="secondary" sx={{ fontSize: 72, justifySelf: 'center' }} />
        <QueryStateBoundary
          query={currentUserQuery}
          loadingLabel="Cargando"
          errorMessage="No pudimos conectarnos. Revisa tu internet y vuelve a intentarlo."
        >
          {() => null}
        </QueryStateBoundary>
      </Box>
    );
  }
  const isLoggedIn = currentUserQuery.data !== null;
  if (audience === 'members' && !isLoggedIn) {
    if (location.pathname === ROUTE_PATHS.home) {
      return <WelcomePage />;
    }
    if (queryClient.getQueryData(HAS_LOGGED_OUT_QUERY_KEY) === true) {
      return <Navigate to={ROUTE_PATHS.home} replace />;
    }
    const returnPath = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTE_PATHS.login} state={{ returnPath }} replace />;
  }
  if (audience === 'guests' && isLoggedIn) {
    return <Navigate to={readReturnPath(location.state)} replace />;
  }
  return <Outlet />;
}
