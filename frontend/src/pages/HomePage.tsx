import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { EntityCard } from '../components/EntityCard';
import { PageContainer } from '../components/PageContainer';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';

const PLANNED_FEATURES = [
  { title: 'Tu colección', detail: 'Guarda los juegos que tienes y marca tus favoritos.' },
  { title: 'Tus partidas', detail: 'Anota qué jugaste, con quién y quién ganó.' },
  { title: 'Tus grupos', detail: 'Mira qué juegos tienen entre todos, sin repetidos.' },
  { title: 'Tus reseñas', detail: 'Puntúa tus juegos y arma tu propio ranking.' },
] as const;

export function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <PageContainer
      title={APP_NAME}
      action={
        user === null ? (
          <Button component={Link} to={ROUTE_PATHS.login} color="inherit">
            Entrar
          </Button>
        ) : null
      }
    >
      {user ? (
        <Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          Hola, {user.username}
        </Typography>
      ) : null}
      <Typography color="textSecondary" sx={{ marginBottom: 2 }}>
        Una app gratuita para organizar tus juegos y tus partidas con quienes juegas. Está en
        construcción, y esto es lo que podrás hacer:
      </Typography>
      <ResponsiveGrid>
        {PLANNED_FEATURES.map(({ title, detail }) => (
          <EntityCard key={title} title={title} details={[detail]} />
        ))}
      </ResponsiveGrid>
      <Button
        component={Link}
        to={user === null ? ROUTE_PATHS.register : ROUTE_PATHS.games}
        variant="contained"
        sx={{ marginTop: 3 }}
      >
        {user === null ? 'Crear cuenta' : 'Ver juegos de prueba'}
      </Button>
    </PageContainer>
  );
}
