import Typography from '@mui/material/Typography';

import { EmptyState } from '../components/EmptyState';
import { EntityCard } from '../components/EntityCard';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { formatGameDetails } from '../features/games/formatGameDetails';
import { useGames } from '../features/games/useGames';

export function GamesPage() {
  const gamesQuery = useGames();

  return (
    <PageContainer>
      <QueryStateBoundary
        query={gamesQuery}
        loadingLabel="Cargando los juegos"
        errorMessage="No pudimos cargar los juegos. Revisa tu conexión y vuelve a intentarlo."
      >
        {(games) =>
          games.length === 0 ? (
            <EmptyState
              title="Aún no hay juegos"
              description="Muy pronto podrás añadir los que tienes."
            />
          ) : (
            <>
              <Typography component="h1" variant="h4">
                Juegos
              </Typography>
              <Typography color="textSecondary" sx={{ marginBottom: 3 }}>
                Una selección de prueba, mientras preparamos el catálogo.
              </Typography>
              <ResponsiveGrid>
                {games.map((game) => (
                  <EntityCard
                    key={game.id}
                    title={game.name}
                    subtitle={game.year_published === null ? null : String(game.year_published)}
                    details={formatGameDetails(game)}
                  />
                ))}
              </ResponsiveGrid>
            </>
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
