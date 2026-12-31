import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EntityCard } from '../components/EntityCard';
import { OptionToggle } from '../components/OptionToggle';
import { PagedContent } from '../components/PagedContent';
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
import { usePageNumber } from '../hooks/usePageNumber';

/** Longer than in other searches, because each one also asks BoardGameGeek. */
const TYPING_PAUSE_MILLISECONDS = 600;
/** There are games with names this short, such as Go. */
const MINIMUM_BGG_SEARCH_LENGTH = 2;
/** As many as in each page of BoardGameGeek. */
const GAMES_PER_PAGE = 8;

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
  const bggSearch = useBggSearch(search, isSearchedInBgg);
  const [catalogPage, openCatalogPage] = usePageNumber(search);
  const changeGameList = useChangeGameList();
  // Adding it by hand is offered last, once the person can see what was found.
  const isSearchFinished = isBggAvailable !== undefined && !bggSearch.query.isLoading;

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
          {(games) => {
            const hasResults = games.length > 0 || (bggSearch.query.data?.page_count ?? 0) > 0;
            return (
              <Stack spacing={3}>
                {games.length > 0 ? (
                  <PagedContent
                    label="Páginas de Meeplario"
                    page={catalogPage}
                    pageCount={Math.ceil(games.length / GAMES_PER_PAGE)}
                    onPageChange={openCatalogPage}
                  >
                    <ResponsiveGrid columnSpans={COVER_CARD_COLUMN_SPANS}>
                      {games
                        .slice((catalogPage - 1) * GAMES_PER_PAGE, catalogPage * GAMES_PER_PAGE)
                        .map(renderGame)}
                    </ResponsiveGrid>
                  </PagedContent>
                ) : null}
                {isSearchedInBgg ? (
                  <PageSection title="En BoardGameGeek">
                    <BggGameAdder
                      search={bggSearch}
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
                {isSearchFinished ? (
                  <Stack spacing={1} sx={{ alignItems: 'center', textAlign: 'center' }}>
                    <Typography color="textSecondary">
                      {isBggAvailable || games.length > 0
                        ? '¿No encuentras lo que buscas?'
                        : `No encontramos “${search}”.`}
                    </Typography>
                    <Button
                      variant={hasResults ? 'outlined' : 'contained'}
                      color={hasResults ? 'secondary' : 'primary'}
                      onClick={() => {
                        setIsAddingByHand(true);
                      }}
                    >
                      Añadirlo a mano
                    </Button>
                  </Stack>
                ) : null}
              </Stack>
            );
          }}
        </QueryStateBoundary>
      ) : null}
    </PageContainer>
  );
}
