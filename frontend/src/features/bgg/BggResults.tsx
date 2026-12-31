import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../../api/httpClient';
import { EntityCard } from '../../components/EntityCard';
import { LoadingIndicator } from '../../components/LoadingIndicator';
import { PagedContent } from '../../components/PagedContent';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import {
  COVER_CARD_COLUMN_SPANS,
  ResponsiveGrid,
  type ColumnSpans,
} from '../../components/ResponsiveGrid';
import type { BggSearchItem } from './bggTypes';
import { PoweredByBgg } from './PoweredByBgg';
import type { BggSearch } from './useBgg';

const LOADING_LABEL = 'Buscando en BoardGameGeek';

/** Why a page has no games to choose. */
function getEmptyText(pageCount: number, searchedName: string): string {
  if (pageCount === 0) {
    return `BoardGameGeek no tiene ningún juego llamado “${searchedName}”. Revisa cómo se escribe.`;
  }
  return pageCount === 1
    ? 'No hay más juegos con ese nombre.'
    : 'Los juegos de esta página ya están en Meeplario.';
}

interface BggResultsProps {
  search: BggSearch;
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
  search: { query, page, openPage },
  searchedName,
  chooseLabel,
  isSaving,
  columnSpans = COVER_CARD_COLUMN_SPANS,
  shownGameIds = [],
  onChoose,
}: BggResultsProps) {
  function renderItems(items: readonly BggSearchItem[], pageCount: number) {
    if (items.length === 0) {
      return <Typography color="textSecondary">{getEmptyText(pageCount, searchedName)}</Typography>;
    }
    return (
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
    );
  }

  return (
    <QueryStateBoundary
      query={query}
      loadingLabel={LOADING_LABEL}
      errorMessage={getErrorMessage(query.error)}
    >
      {({ games, page_count: pageCount }) => (
        <Stack spacing={2}>
          <PagedContent
            label="Páginas de BoardGameGeek"
            page={page}
            pageCount={pageCount}
            onPageChange={openPage}
          >
            {query.isPlaceholderData ? (
              <LoadingIndicator label={LOADING_LABEL} />
            ) : (
              renderItems(
                games.filter(
                  ({ game_id: gameId }) => gameId === null || !shownGameIds.includes(gameId),
                ),
                pageCount,
              )
            )}
          </PagedContent>
          <PoweredByBgg />
        </Stack>
      )}
    </QueryStateBoundary>
  );
}
