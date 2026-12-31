import AddIcon from '@mui/icons-material/Add';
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
import { GAME_LIST_LABELS, GAME_LIST_PARAMETER } from '../features/games/gameLists';
import type { GameList } from '../features/games/gameTypes';
import { useGames } from '../features/games/useGames';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const LIST_ORDER = ['collection', 'wishlist', 'favorites'] as const;
const LIST_OPTIONS = LIST_ORDER.map((value) => ({ value, label: GAME_LIST_LABELS[value] }));

const EMPTY_LIST_TEXTS: Record<GameList, { title: string; description: string }> = {
  collection: {
    title: 'Aún no tienes juegos',
    description: 'Busca uno que tengas y toca «Lo tengo» para guardarlo aquí.',
  },
  favorites: {
    title: 'Aún no tienes favoritos',
    description: 'Toca el corazón de un juego para guardarlo aquí.',
  },
  wishlist: {
    title: 'Tu lista de deseos está vacía',
    description: 'Busca uno que te gustaría tener y toca «Lo quiero» para guardarlo aquí.',
  },
};

export function GamesPage() {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());

  const requestedList = searchParameters.get(GAME_LIST_PARAMETER);
  const gameList = LIST_ORDER.find((value) => value === requestedList) ?? 'collection';
  const gamesQuery = useGames({ search, gameList });

  const addGameButton = (
    <Button component={Link} to={ROUTE_PATHS.addGame} variant="contained">
      Añadir juego
    </Button>
  );

  return (
    <PageContainer
      title="Juegos"
      action={
        <Button
          component={Link}
          to={ROUTE_PATHS.addGame}
          variant="contained"
          color="secondary"
          startIcon={<AddIcon />}
          sx={{ flexShrink: 0 }}
        >
          Añadir juego
        </Button>
      }
    >
      <Stack spacing={2} sx={{ marginBottom: 3 }}>
        <OptionToggle
          label="Tus listas"
          options={LIST_OPTIONS}
          value={gameList}
          onChange={(selectedList) => {
            setSearchParameters({ [GAME_LIST_PARAMETER]: selectedList }, { replace: true });
          }}
        />
        <SearchField
          label={`Buscar en ${GAME_LIST_LABELS[gameList]}`}
          value={searchText}
          onValueChange={setSearchText}
        />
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
                : EMPTY_LIST_TEXTS[gameList])}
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
