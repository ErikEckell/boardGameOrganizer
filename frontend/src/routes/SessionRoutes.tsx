import Box from '@mui/material/Box';
import { Navigate, Outlet, useLocation } from 'react-router';

import { MeepleIcon } from '../components/MeepleIcon';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { readReturnPath } from './returnPath';

interface SessionRoutesProps {
  audience: 'members' | 'guests';
}

/** Without a session there is only the way in, which later returns here. With one, it is skipped. */
export function SessionRoutes({ audience }: SessionRoutesProps) {
  const location = useLocation();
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
    const returnPath = `${location.pathname}${location.search}`;
    return <Navigate to={ROUTE_PATHS.login} state={{ returnPath }} replace />;
  }
  if (audience === 'guests' && isLoggedIn) {
    return <Navigate to={readReturnPath(location.state)} replace />;
  }
  return <Outlet />;
}
