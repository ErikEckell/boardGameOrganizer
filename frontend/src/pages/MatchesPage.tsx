import Button from '@mui/material/Button';
import { Link } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { ROUTE_PATHS } from '../constants/routePaths';
import { MatchList } from '../features/matches/MatchList';

export function MatchesPage() {
  return (
    <PageContainer
      title="Tus partidas"
      action={
        <Button component={Link} to={ROUTE_PATHS.recordMatch} color="inherit">
          Registrar
        </Button>
      }
    >
      <MatchList
        emptyState={
          <EmptyState
            title="Aún no hay partidas"
            description="Anota qué jugaste, con quién y quién ganó."
            action={
              <Button component={Link} to={ROUTE_PATHS.recordMatch} variant="contained">
                Registrar partida
              </Button>
            }
          />
        }
      />
    </PageContainer>
  );
}
