import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { EntityCard } from '../components/EntityCard';
import { PageContainer } from '../components/PageContainer';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { ROUTE_PATHS } from '../constants/routePaths';

const PLANNED_FEATURES = [
  { title: 'Tu colección', detail: 'Guarda los juegos que tienes y marca tus favoritos.' },
  { title: 'Tus partidas', detail: 'Anota qué jugaste, con quién y quién ganó.' },
  { title: 'Tus grupos', detail: 'Mira qué juegos tienen entre todos, sin repetidos.' },
  { title: 'Tus reseñas', detail: 'Puntúa tus juegos y arma tu propio ranking.' },
] as const;

export function HomePage() {
  return (
    <PageContainer>
      <Typography component="h1" variant="h4">
        Mis juegos de mesa
      </Typography>
      <Typography color="textSecondary" sx={{ marginY: 2 }}>
        Una app gratuita para organizar tus juegos y tus partidas con quienes juegas. Está en
        construcción, y esto es lo que podrás hacer:
      </Typography>
      <ResponsiveGrid>
        {PLANNED_FEATURES.map(({ title, detail }) => (
          <EntityCard key={title} title={title} details={[detail]} />
        ))}
      </ResponsiveGrid>
      <Button component={Link} to={ROUTE_PATHS.games} variant="contained" sx={{ marginTop: 3 }}>
        Ver juegos de prueba
      </Button>
    </PageContainer>
  );
}
