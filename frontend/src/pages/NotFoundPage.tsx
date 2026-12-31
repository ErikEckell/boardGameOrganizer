import Button from '@mui/material/Button';
import { Link } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { ROUTE_PATHS } from '../constants/routePaths';

export function NotFoundPage() {
  return (
    <PageContainer title="Página no encontrada">
      <EmptyState
        title="No encontramos esta página"
        description="Puede que el enlace esté mal escrito o que ya no exista."
        action={
          <Button component={Link} to={ROUTE_PATHS.home} variant="contained">
            Volver al inicio
          </Button>
        }
      />
    </PageContainer>
  );
}
