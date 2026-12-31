import Typography from '@mui/material/Typography';

import { EntityCard } from '../components/EntityCard';
import { PageContainer } from '../components/PageContainer';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { ConfirmationsNotice } from '../features/bgg/ConfirmationsNotice';

const SHORTCUTS = [
  {
    title: '¿Qué jugamos hoy?',
    detail: 'Según cuántos son y cuánto tiempo tienen.',
    path: ROUTE_PATHS.suggestions,
  },
  {
    title: 'Tus partidas',
    detail: 'Qué jugaste, con quién y quién ganó.',
    path: ROUTE_PATHS.matches,
  },
  {
    title: 'Añadir un juego',
    detail: 'A tu colección o a tus deseos.',
    path: ROUTE_PATHS.addGame,
  },
  {
    title: 'Tus grupos',
    detail: 'Los juegos de todos en una sola lista.',
    path: ROUTE_PATHS.groups,
  },
  {
    title: 'Rankings',
    detail: 'Los juegos mejor valorados, por ti y por los demás.',
    path: ROUTE_PATHS.rankings,
  },
  {
    title: 'Estadísticas y logros',
    detail: 'Tus victorias, tus rachas y lo que más juegas.',
    path: ROUTE_PATHS.statistics,
  },
] as const;

export function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <PageContainer title={APP_NAME}>
      <Typography component="h2" variant="h6" sx={{ marginBottom: 2, overflowWrap: 'anywhere' }}>
        Hola, {user?.username}
      </Typography>
      <ConfirmationsNotice />
      <ResponsiveGrid columnSpans={{ xs: 12, sm: 6, md: 4 }}>
        {SHORTCUTS.map(({ title, detail, path }) => (
          <EntityCard key={path} title={title} details={[detail]} to={path} />
        ))}
      </ResponsiveGrid>
    </PageContainer>
  );
}
