import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { LoadMoreButton } from '../components/LoadMoreButton';
import { OptionToggle } from '../components/OptionToggle';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { SearchField } from '../components/SearchField';
import { ROUTE_PATHS } from '../constants/routePaths';
import { PoweredByBgg } from '../features/bgg/PoweredByBgg';
import { GameCard } from '../features/games/GameCard';
import type { GameList } from '../features/games/gameTypes';
import { useGames } from '../features/games/useGames';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

type GamesView = GameList | 'catalog';

const VIEW_PARAMETER = 'list';
const GAMES_VIEWS: readonly { value: GamesView; label: string }[] = [
  { value: 'collection', label: 'Tengo' },
  { value: 'favorites', label: 'Favoritos' },
  { value: 'wishlist', label: 'Deseos' },
  { value: 'catalog', label: 'Todos' },
];

const EMPTY_VIEW_TEXTS: Record<GamesView, { title: string; description: string }> = {
  collection: {
    title: 'Aún no tienes juegos',
    description: 'Añade el primero para registrar partidas y compartir tu lista.',
  },
  favorites: {
    title: 'Aún no tienes favoritos',
    description: 'Toca el corazón de un juego para guardarlo aquí.',
  },
  wishlist: {
    title: 'Tu lista de deseos está vacía',
    description: 'Guarda aquí los juegos que te gustaría tener.',
  },
  catalog: {
    title: 'Aún no hay juegos',
    description: 'Cuando alguien añada uno, aparecerá aquí para todos.',
  },
};

export function GamesPage() {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());

  const requestedView = searchParameters.get(VIEW_PARAMETER);
  const view = GAMES_VIEWS.find(({ value }) => value === requestedView)?.value ?? 'collection';
  const gamesQuery = useGames({ search, gameList: view === 'catalog' ? undefined : view });

  const addGameButton = (
    <Button component={Link} to={ROUTE_PATHS.addGame} variant="contained">
      Añadir juego
    </Button>
  );

  return (
    <PageContainer
      title="Juegos"
      action={
        <Button component={Link} to={ROUTE_PATHS.addGame} color="inherit">
          Añadir
        </Button>
      }
    >
      <Stack spacing={2} sx={{ marginBottom: 3 }}>
        <OptionToggle
          label="Lista"
          options={GAMES_VIEWS}
          value={view}
          onChange={(selectedView) => {
            setSearchParameters({ [VIEW_PARAMETER]: selectedView }, { replace: true });
          }}
        />
        <SearchField label="Buscar un juego" value={searchText} onValueChange={setSearchText} />
      </Stack>
      <QueryStateBoundary
        query={gamesQuery}
        loadingLabel="Cargando los juegos"
        errorMessage="No pudimos cargar los juegos. Revisa tu conexión y vuelve a intentarlo."
      >
        {(games) =>
          games.length === 0 ? (
            <EmptyState
              {...(search
                ? {
                    title: `No encontramos "${search}"`,
                    description: 'Prueba con otro nombre o añádelo.',
                  }
                : EMPTY_VIEW_TEXTS[view])}
              action={addGameButton}
            />
          ) : (
            <>
              <ResponsiveGrid>
                {games.map((game) => (
                  <GameCard key={game.id} game={game} />
                ))}
              </ResponsiveGrid>
              <LoadMoreButton label="Ver más juegos" query={gamesQuery} />
              {games.some(({ thumbnail_url }) => thumbnail_url !== null) ? (
                <Box sx={{ marginTop: 3 }}>
                  <PoweredByBgg />
                </Box>
              ) : null}
            </>
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
