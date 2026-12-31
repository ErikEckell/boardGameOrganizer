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
import { COVER_CARD_COLUMN_SPANS, ResponsiveGrid } from '../components/ResponsiveGrid';
import { SearchField } from '../components/SearchField';
import { BggGameAdder } from '../features/bgg/BggGameAdder';
import { useBggSearch, useIsBggAvailable } from '../features/bgg/useBgg';
import { formatGameDetails } from '../features/games/formatGameDetails';
import { getGamePath } from '../features/games/gameLinks';
import type { GameSummary } from '../features/games/gameTypes';
import { NewGameEditor } from '../features/games/NewGameEditor';
import { useChangeGameList } from '../features/games/useGameMutations';
import { useGames } from '../features/games/useGames';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

/** Longer than in other searches, because each one also asks BoardGameGeek. */
const TYPING_PAUSE_MILLISECONDS = 600;
/** There are games with names this short, such as Go. */
const MINIMUM_BGG_SEARCH_LENGTH = 2;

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
  const search = useDebouncedValue(searchText.trim(), TYPING_PAUSE_MILLISECONDS);
  const gamesQuery = useGames({ search }, search !== '');
  const isBggAvailable = useIsBggAvailable();
  const isSearchedInBgg = isBggAvailable === true && search.length >= MINIMUM_BGG_SEARCH_LENGTH;
  const bggQuery = useBggSearch(search, isSearchedInBgg);
  const changeGameList = useChangeGameList();
  // When BoardGameGeek cannot answer, by hand is the only way to add a game.
  const isMissingInBgg =
    isBggAvailable === false ||
    (isSearchedInBgg && (bggQuery.isError || bggQuery.data?.length === 0));

  function openGame({ id }: { id: number }) {
    void navigate(getGamePath(id), { replace: true });
  }

  function renderGame(game: GameSummary) {
    const isAlreadySaved =
      game.is_in_collection || (targetList === 'wishlist' && game.is_in_wishlist);
    return (
      <EntityCard
        key={game.id}
        title={game.name}
        subtitle={game.year_published === null ? null : String(game.year_published)}
        details={formatGameDetails(game)}
        imageUrl={game.thumbnail_url}
        coverPosition="top"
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
            {isAlreadySaved ? getSavedLabel(game) : 'Añadir'}
          </Button>
        }
      />
    );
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
              {games.length > 0 ? (
                <ResponsiveGrid columnSpans={COVER_CARD_COLUMN_SPANS}>
                  {games.map(renderGame)}
                </ResponsiveGrid>
              ) : null}
              {isSearchedInBgg ? (
                <PageSection title="En BoardGameGeek">
                  <BggGameAdder
                    searchQuery={bggQuery}
                    searchedName={search}
                    gameList={targetList}
                    shownGameIds={games.map(({ id }) => id)}
                    onAdded={openGame}
                  />
                </PageSection>
              ) : null}
              {isBggAvailable === true && !isSearchedInBgg ? (
                <Typography color="textSecondary" sx={{ textAlign: 'center' }}>
                  Escribe al menos {MINIMUM_BGG_SEARCH_LENGTH} letras.
                </Typography>
              ) : null}
              {isMissingInBgg ? (
                <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
                  {isSearchedInBgg ? null : (
                    <Typography color="textSecondary">
                      {games.length === 0
                        ? `No encontramos “${search}”.`
                        : '¿No es ninguno de estos?'}
                    </Typography>
                  )}
                  <Button
                    variant={games.length === 0 ? 'contained' : 'outlined'}
                    color={games.length === 0 ? 'primary' : 'secondary'}
                    onClick={() => {
                      setIsAddingByHand(true);
                    }}
                  >
                    Añadirlo a mano
                  </Button>
                </Stack>
              ) : null}
            </Stack>
          )}
        </QueryStateBoundary>
      ) : null}
    </PageContainer>
  );
}
