import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { OptionToggle } from '../components/OptionToggle';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { SearchField } from '../components/SearchField';
import { BggGameAdder } from '../features/bgg/BggGameAdder';
import { PoweredByBgg } from '../features/bgg/PoweredByBgg';
import { type BggSearch, useBggSearch, useIsBggAvailable } from '../features/bgg/useBgg';
import { CatalogGames } from '../features/games/CatalogGames';
import { getGamePath } from '../features/games/gameLinks';
import { TARGET_LISTS, type TargetList } from '../features/games/gameLists';
import { NewGameEditor } from '../features/games/NewGameEditor';
import { useGames } from '../features/games/useGames';
import { useDebouncedValue } from '../hooks/useDebouncedValue';

/** Longer than in other searches, because each one also asks BoardGameGeek. */
const TYPING_PAUSE_MILLISECONDS = 600;
/** There are games with names this short, such as Go. */
const MINIMUM_BGG_SEARCH_LENGTH = 2;
const CATALOG_TITLE = 'Ya en Meeplario';

interface GameAdderProps {
  onAdded: (game: { id: number }) => void;
}

function ManualGameAdder({ initialName, onAdded }: GameAdderProps & { initialName: string }) {
  const [targetList, setTargetList] = useState<TargetList>('collection');

  return (
    <Stack spacing={3}>
      <OptionToggle
        label="¿Lo tienes o lo quieres?"
        options={TARGET_LISTS}
        value={targetList}
        onChange={setTargetList}
      />
      <NewGameEditor initialName={initialName} gameList={targetList} onAdded={onAdded} />
    </Stack>
  );
}

/** What can be added before writing anything. It is only a shortcut, so it can be missing. */
function CatalogShortcut({ onAdded }: GameAdderProps) {
  const catalogQuery = useGames();
  const games = catalogQuery.data ?? [];

  return games.length === 0 ? null : (
    <PageSection title={CATALOG_TITLE}>
      <CatalogGames games={games} search="" query={catalogQuery} onAdded={onAdded} />
      {games.some(({ thumbnail_url }) => thumbnail_url !== null) ? <PoweredByBgg /> : null}
    </PageSection>
  );
}

interface SearchResultsProps extends GameAdderProps {
  search: string;
  /** Undefined until it is known. */
  isBggAvailable: boolean | undefined;
  /** Null when this search does not ask BoardGameGeek. */
  bggSearch: BggSearch | null;
  onAddByHand: () => void;
}

function SearchResults({
  search,
  isBggAvailable,
  bggSearch,
  onAdded,
  onAddByHand,
}: SearchResultsProps) {
  const gamesQuery = useGames({ search });
  // Adding it by hand is offered last, once the person can see what was found.
  const isSearchFinished = isBggAvailable !== undefined && !bggSearch?.query.isLoading;

  return (
    <QueryStateBoundary
      query={gamesQuery}
      loadingLabel="Buscando"
      errorMessage="No pudimos buscar. Revisa tu conexión y vuelve a intentarlo."
    >
      {(games) => {
        const hasResults = games.length > 0 || (bggSearch?.query.data?.page_count ?? 0) > 0;
        return (
          <>
            {games.length > 0 ? (
              <PageSection title={CATALOG_TITLE}>
                <CatalogGames games={games} search={search} query={gamesQuery} onAdded={onAdded} />
              </PageSection>
            ) : null}
            {bggSearch ? (
              <PageSection title="En BoardGameGeek">
                <BggGameAdder
                  search={bggSearch}
                  searchedName={search}
                  shownGameIds={games.map(({ id }) => id)}
                  onAdded={onAdded}
                />
              </PageSection>
            ) : null}
            {isBggAvailable === true && !bggSearch ? (
              <Typography color="textSecondary" sx={{ marginBottom: 3, textAlign: 'center' }}>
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
                  onClick={onAddByHand}
                >
                  Añadirlo a mano
                </Button>
              </Stack>
            ) : null}
          </>
        );
      }}
    </QueryStateBoundary>
  );
}

export function AddGamePage() {
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [isAddingByHand, setIsAddingByHand] = useState(false);
  // Asked when the page opens, so the first search does not wait for it.
  const isBggAvailable = useIsBggAvailable();
  const search = useDebouncedValue(searchText.trim(), TYPING_PAUSE_MILLISECONDS);
  const isSearchedInBgg = isBggAvailable === true && search.length >= MINIMUM_BGG_SEARCH_LENGTH;
  const bggSearch = useBggSearch(search, isSearchedInBgg);

  function openGame({ id }: { id: number }) {
    void navigate(getGamePath(id), { replace: true });
  }

  if (isAddingByHand) {
    return (
      <PageContainer title="Añadir juego">
        <ManualGameAdder initialName={searchText.trim()} onAdded={openGame} />
      </PageContainer>
    );
  }
  return (
    <PageContainer title="Añadir juego">
      <Stack spacing={1} sx={{ marginBottom: 3 }}>
        <SearchField
          label="¿Qué juego quieres añadir?"
          value={searchText}
          onValueChange={setSearchText}
        />
        <Typography variant="body2" color="textSecondary">
          «Lo tengo» lo guarda en Mis juegos y «Lo quiero», en Deseos.
        </Typography>
      </Stack>
      {search === '' ? (
        <CatalogShortcut onAdded={openGame} />
      ) : (
        <SearchResults
          search={search}
          isBggAvailable={isBggAvailable}
          bggSearch={isSearchedInBgg ? bggSearch : null}
          onAdded={openGame}
          onAddByHand={() => {
            setIsAddingByHand(true);
          }}
        />
      )}
    </PageContainer>
  );
}
