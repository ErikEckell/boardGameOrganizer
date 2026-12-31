import Skeleton from '@mui/material/Skeleton';

import { PageSection } from '../../components/PageSection';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { TextLink } from '../../components/TextLink';
import { ROUTE_PATHS } from '../../constants/routePaths';
import { MatchCard } from './MatchCard';
import { useMatches } from './useMatches';

const VISIBLE_MATCHES = 3;
const CARD_HEIGHT_PIXELS = 160;

/** An extra on the home page, so without matches, or if they fail, it takes no space. */
export function RecentMatches() {
  const { data: matches = [], isPending } = useMatches();

  if (!isPending && matches.length === 0) {
    return null;
  }
  return (
    <PageSection
      title="Últimas partidas"
      action={<TextLink to={ROUTE_PATHS.matches}>Ver todas</TextLink>}
    >
      <ResponsiveGrid>
        {isPending
          ? // It keeps the place, so what is below does not move under the finger.
            Array.from({ length: VISIBLE_MATCHES }, (_card, position) => (
              <Skeleton key={position} variant="rounded" height={CARD_HEIGHT_PIXELS} />
            ))
          : matches
              .slice(0, VISIBLE_MATCHES)
              .map((match) => <MatchCard key={match.id} match={match} />)}
      </ResponsiveGrid>
    </PageSection>
  );
}
