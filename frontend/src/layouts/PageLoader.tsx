import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router';

import { LoadingIndicator } from '../components/LoadingIndicator';
import { PageErrorBoundary } from '../components/PageErrorBoundary';

/** Waits for the page to download, and explains it when it cannot. */
export function PageLoader() {
  const { pathname } = useLocation();

  return (
    <PageErrorBoundary key={pathname}>
      <Suspense fallback={<LoadingIndicator label="Cargando la página" />}>
        <Outlet />
      </Suspense>
    </PageErrorBoundary>
  );
}
