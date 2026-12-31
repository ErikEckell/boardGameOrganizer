import type { ReactNode } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import { LoadMoreButton } from '../../components/LoadMoreButton';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { MatchCard } from './MatchCard';
import { type MatchFilters, useMatches } from './useMatches';

interface MatchListProps {
  filters?: MatchFilters;
  /** What to show when there are no matches yet. */
  emptyState: ReactNode;
}

export function MatchList({ filters = {}, emptyState }: MatchListProps) {
  const matchesQuery = useMatches(filters);

  return (
    <QueryStateBoundary
      query={matchesQuery}
      loadingLabel="Cargando las partidas"
      errorMessage={getErrorMessage(matchesQuery.error)}
    >
      {(matches) =>
        matches.length === 0 ? (
          emptyState
        ) : (
          <>
            <ResponsiveGrid>
              {matches.map((match) => (
                <MatchCard key={match.id} match={match} />
              ))}
            </ResponsiveGrid>
            <LoadMoreButton label="Ver más partidas" query={matchesQuery} />
          </>
        )
      }
    </QueryStateBoundary>
  );
}
