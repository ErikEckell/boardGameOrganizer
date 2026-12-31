import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../../api/httpClient';
import { EntityCard } from '../../components/EntityCard';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import {
  COVER_CARD_COLUMN_SPANS,
  ResponsiveGrid,
  type ColumnSpans,
} from '../../components/ResponsiveGrid';
import type { BggSearchItem } from './bggTypes';
import { PoweredByBgg } from './PoweredByBgg';
import type { useBggSearch } from './useBgg';

function getEmptyText(items: readonly BggSearchItem[], searchedName: string): string {
  return items.length === 0
    ? `BoardGameGeek no tiene ningún juego llamado “${searchedName}”. Revisa cómo se escribe.`
    : 'No hay más juegos con ese nombre.';
}

interface BggResultsProps {
  searchQuery: ReturnType<typeof useBggSearch>;
  searchedName: string;
  chooseLabel: string;
  isSaving: boolean;
  columnSpans?: ColumnSpans;
  /** Games of the catalog that are already on screen, to not show them twice. */
  shownGameIds?: readonly number[];
  onChoose: (item: BggSearchItem) => void;
}

/** Games of BoardGameGeek with that name, to choose one. */
export function BggResults({
  searchQuery,
  searchedName,
  chooseLabel,
  isSaving,
  columnSpans = COVER_CARD_COLUMN_SPANS,
  shownGameIds = [],
  onChoose,
}: BggResultsProps) {
  const newItems = searchQuery.data?.filter(
    ({ game_id: gameId }) => gameId === null || !shownGameIds.includes(gameId),
  );

  return (
    <QueryStateBoundary
      query={{ ...searchQuery, data: newItems }}
      loadingLabel="Buscando en BoardGameGeek"
      errorMessage={getErrorMessage(searchQuery.error)}
    >
      {(items) => (
        <Stack spacing={2}>
          {items.length === 0 ? (
            <Typography color="textSecondary">
              {getEmptyText(searchQuery.data ?? [], searchedName)}
            </Typography>
          ) : (
            <ResponsiveGrid columnSpans={columnSpans}>
              {items.map((item) => (
                <EntityCard
                  key={item.bgg_id}
                  title={item.name}
                  imageUrl={item.thumbnail_url}
                  coverPosition="top"
                  subtitle={item.year_published === null ? null : String(item.year_published)}
                  details={item.is_expansion ? ['Expansión'] : []}
                  actions={
                    <Button
                      color="secondary"
                      disabled={isSaving}
                      aria-label={[chooseLabel, item.name, item.year_published]
                        .filter((part) => part !== null)
                        .join(' ')}
                      onClick={() => {
                        onChoose(item);
                      }}
                    >
                      {chooseLabel}
                    </Button>
                  }
                />
              ))}
            </ResponsiveGrid>
          )}
          <PoweredByBgg />
        </Stack>
      )}
    </QueryStateBoundary>
  );
}
