import Button from '@mui/material/Button';
import { Component, type ReactNode } from 'react';

import { EmptyState } from './EmptyState';
import { PageContainer } from './PageContainer';

interface PageErrorBoundaryProps {
  children: ReactNode;
}

interface PageErrorBoundaryState {
  hasFailed: boolean;
}

/**
 * Keeps the navigation on screen when a page fails. It happens without internet, or when a new
 * version was published while the app was open and the old files no longer exist.
 */
export class PageErrorBoundary extends Component<PageErrorBoundaryProps, PageErrorBoundaryState> {
  override state: PageErrorBoundaryState = { hasFailed: false };

  static getDerivedStateFromError(): PageErrorBoundaryState {
    return { hasFailed: true };
  }

  override render() {
    if (!this.state.hasFailed) {
      return this.props.children;
    }
    return (
      <PageContainer title="Algo salió mal">
        <EmptyState
          title="No pudimos abrir esta página"
          description="Revisa tu conexión y vuelve a cargarla."
          action={
            <Button
              variant="contained"
              onClick={() => {
                window.location.reload();
              }}
            >
              Volver a cargar
            </Button>
          }
        />
      </PageContainer>
    );
  }
}
