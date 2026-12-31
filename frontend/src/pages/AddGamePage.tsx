import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EntityCard } from '../components/EntityCard';
import { OptionToggle } from '../components/OptionToggle';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { SearchField } from '../components/SearchField';
import { BggGameAdder } from '../features/bgg/BggGameAdder';
import { useIsBggAvailable } from '../features/bgg/useBgg';
import { formatGameDetails } from '../features/games/formatGameDetails';
import { getGamePath } from '../features/games/gameLinks';
import type { GameSummary } from '../features/games/gameTypes';
import { NewGameEditor } from '../features/games/NewGameEditor';
import { useChangeGameList } from '../features/games/useGameMutations';
import { useGames } from '../features/games/useGames';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

const TARGET_LISTS = [
  { value: 'collection', label: 'Lo tengo' },
  { value: 'wishlist', label: 'Lo quiero' },
] as const;

type TargetList = (typeof TARGET_LISTS)[number]['value'];

function getSavedLabel(game: GameSummary): string | null {
  if (game.is_in_collection) {
    return 'Ya lo tienes';
  }
  return game.is_in_wishlist ? 'Está en tus deseos' : null;
}

export function AddGamePage() {
  const navigate = useNavigate();
  const [targetList, setTargetList] = useState<TargetList>('collection');
  const [searchText, setSearchText] = useState('');
  const [isAddingByHand, setIsAddingByHand] = useState(false);
  const [bggSearch, setBggSearch] = useState<string | null>(null);
  const isBggAvailable = useIsBggAvailable();
  const search = useDebouncedValue(searchText.trim());
  const gamesQuery = useGames({ search }, search !== '');
  const changeGameList = useChangeGameList();
  const isBggOffered = isBggAvailable && bggSearch !== search;

  function openGame({ id }: { id: number }) {
    void navigate(getGamePath(id), { replace: true });
  }

  return (
    <PageContainer title="Añadir juego">
      <Stack spacing={2} sx={{ marginBottom: 3 }}>
        <OptionToggle
          label="Dónde guardarlo"
          options={TARGET_LISTS}
          value={targetList}
          onChange={setTargetList}
        />
        {isAddingByHand ? null : (
          <SearchField
            label="¿Qué juego quieres añadir?"
            value={searchText}
            onValueChange={setSearchText}
          />
        )}
        {changeGameList.isError ? (
          <Alert severity="error">{getErrorMessage(changeGameList.error)}</Alert>
        ) : null}
      </Stack>
      {isAddingByHand ? (
        <NewGameEditor initialName={searchText.trim()} gameList={targetList} onAdded={openGame} />
      ) : null}
      {!isAddingByHand && search !== '' ? (
        <QueryStateBoundary
          query={gamesQuery}
          loadingLabel="Buscando"
          errorMessage="No pudimos buscar. Revisa tu conexión y vuelve a intentarlo."
        >
          {(games) => (
            <Stack spacing={3}>
              <ResponsiveGrid>
                {games.map((game) => {
                  const savedLabel = getSavedLabel(game);
                  const isAlreadySaved =
                    game.is_in_collection || (targetList === 'wishlist' && game.is_in_wishlist);
                  return (
                    <EntityCard
                      key={game.id}
                      title={game.name}
                      subtitle={game.year_published === null ? null : String(game.year_published)}
                      details={formatGameDetails(game)}
                      imageUrl={game.thumbnail_url}
                      to={getGamePath(game.id)}
                      actions={
                        <Button
                          color="secondary"
                          disabled={isAlreadySaved || changeGameList.isPending}
                          aria-label={`Añadir ${game.name}`}
                          onClick={() => {
                            changeGameList.mutate(
                              { gameId: game.id, gameList: targetList, isIncluded: true },
                              {
                                onSuccess: () => {
                                  openGame(game);
                                },
                              },
                            );
                          }}
                        >
                          {isAlreadySaved ? savedLabel : 'Añadir'}
                        </Button>
                      }
                    />
                  );
                })}
              </ResponsiveGrid>
              {isBggAvailable && bggSearch === search ? (
                <PageSection title="En BoardGameGeek">
                  <BggGameAdder searchedName={search} gameList={targetList} onAdded={openGame} />
                </PageSection>
              ) : null}
              <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
                <Typography color="textSecondary">
                  {games.length === 0 && bggSearch !== search
                    ? `No encontramos “${search}”.`
                    : '¿No es ninguno de estos?'}
                </Typography>
                {isBggOffered ? (
                  <Button
                    variant={games.length === 0 ? 'contained' : 'outlined'}
                    color={games.length === 0 ? 'primary' : 'secondary'}
                    onClick={() => {
                      setBggSearch(search);
                    }}
                  >
                    Buscar en BoardGameGeek
                  </Button>
                ) : null}
                <Button
                  variant={games.length === 0 && !isBggOffered ? 'contained' : 'outlined'}
                  color={games.length === 0 && !isBggOffered ? 'primary' : 'secondary'}
                  onClick={() => {
                    setIsAddingByHand(true);
                  }}
                >
                  Añadirlo a mano
                </Button>
              </Stack>
            </Stack>
          )}
        </QueryStateBoundary>
      ) : null}
    </PageContainer>
  );
}
