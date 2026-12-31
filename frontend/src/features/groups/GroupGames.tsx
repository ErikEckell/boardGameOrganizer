import Box from '@mui/material/Box';
import { useState } from 'react';

import { EmptyState } from '../../components/EmptyState';
import { LoadMoreButton } from '../../components/LoadMoreButton';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { SearchField } from '../../components/SearchField';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { GameCard } from '../games/GameCard';
import { formatGameOwners } from './formatGroup';
import type { SharedGameList } from './groupTypes';
import { useGroupGames } from './useGroups';

const EMPTY_LIST_TEXTS: Record<SharedGameList, { title: string; description: string }> = {
  collection: {
    title: 'Aún no hay juegos en el grupo',
    description: 'Aquí aparecerán los juegos que tengan sus miembros.',
  },
  wishlist: {
    title: 'Nadie ha guardado deseos',
    description: 'Aquí verán qué juegos quiere cada uno, y si alguien ya los tiene.',
  },
};

interface GroupGamesProps {
  groupId: number;
  gameList: SharedGameList;
}

export function GroupGames({ groupId, gameList }: GroupGamesProps) {
  const [searchText, setSearchText] = useState('');
  const search = useDebouncedValue(searchText.trim());
  const gamesQuery = useGroupGames(groupId, gameList, search);

  return (
    <>
      <Box sx={{ marginBottom: 3 }}>
        <SearchField label="Buscar un juego" value={searchText} onValueChange={setSearchText} />
      </Box>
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
                    description: 'Nadie del grupo lo tiene en su lista.',
                  }
                : EMPTY_LIST_TEXTS[gameList])}
            />
          ) : (
            <>
              <ResponsiveGrid>
                {games.map((game) => (
                  <GameCard key={game.id} game={game} extraDetails={formatGameOwners(game)} />
                ))}
              </ResponsiveGrid>
              <LoadMoreButton label="Ver más juegos" query={gamesQuery} />
            </>
          )
        }
      </QueryStateBoundary>
    </>
  );
}
