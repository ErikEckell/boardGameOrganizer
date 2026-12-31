import type { ReactNode } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import { EntityCard } from '../../components/EntityCard';
import { LoadMoreButton } from '../../components/LoadMoreButton';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { formatMatchDate, formatMatchResult, formatPlayers } from './formatMatch';
import { getMatchPath } from './matchLinks';
import type { MatchSummary } from './matchTypes';
import { type MatchFilters, useMatches } from './useMatches';

function MatchCard({ match }: { match: MatchSummary }) {
  const players = match.sides.flatMap((side) => side.players);
  return (
    <EntityCard
      title={match.game.name}
      subtitle={formatMatchDate(match.played_on)}
      details={[
        formatMatchResult(match),
        ...(players.length > 1 ? [`Jugaron ${formatPlayers(players)}`] : []),
        ...(match.group ? [`En ${match.group.name}`] : []),
      ]}
      to={getMatchPath(match.id)}
    />
  );
}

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
