import { Navigate, Outlet, useLocation } from 'react-router';

import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { readReturnPath } from './returnPath';

interface SessionRoutesProps {
  audience: 'members' | 'guests';
}

/** Private pages ask to log in and then return here. Login pages are skipped with a session. */
export function SessionRoutes({ audience }: SessionRoutesProps) {
  const location = useLocation();
  const currentUserQuery = useCurrentUser();

  if (currentUserQuery.data === undefined) {
    return (
      <PageContainer title={APP_NAME}>
        <QueryStateBoundary
          query={currentUserQuery}
          loadingLabel="Cargando"
          errorMessage="No pudimos conectarnos. Revisa tu internet y vuelve a intentarlo."
        >
          {() => null}
        </QueryStateBoundary>
      </PageContainer>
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
