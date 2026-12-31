import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../../api/httpClient';
import { EntityCard } from '../../components/EntityCard';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import type { BggSearchItem } from './bggTypes';
import { PoweredByBgg } from './PoweredByBgg';
import { useBggSearch } from './useBgg';

type ColumnSpans = Parameters<typeof ResponsiveGrid>[0]['columnSpans'];

interface BggResultsProps {
  searchedName: string;
  chooseLabel: string;
  isSaving: boolean;
  columnSpans?: ColumnSpans;
  onChoose: (item: BggSearchItem) => void;
}

/** Games of BoardGameGeek with that name, to choose one. */
export function BggResults({
  searchedName,
  chooseLabel,
  isSaving,
  columnSpans,
  onChoose,
}: BggResultsProps) {
  const searchQuery = useBggSearch(searchedName);

  return (
    <QueryStateBoundary
      query={searchQuery}
      loadingLabel="Buscando en BoardGameGeek"
      errorMessage={getErrorMessage(searchQuery.error)}
    >
      {(items) => (
        <Stack spacing={2}>
          {items.length === 0 ? (
            <Typography color="textSecondary">
              BoardGameGeek no tiene ningún juego llamado “{searchedName}”. Revisa cómo se escribe.
            </Typography>
          ) : (
            <ResponsiveGrid {...(columnSpans ? { columnSpans } : {})}>
              {items.map((item) => (
                <EntityCard
                  key={item.bgg_id}
                  title={item.name}
                  imageUrl={item.thumbnail_url}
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
