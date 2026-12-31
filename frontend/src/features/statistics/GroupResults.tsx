import { MeepleRow } from '../../components/MeepleRow';
import { PageSection } from '../../components/PageSection';
import { RankedList } from '../../components/RankedList';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { StatTile } from '../../components/StatTile';
import { getPieceColor } from '../../theme/pieceColors';
import { formatPlayingTime, formatWinCount, formatWinPercentage } from './formatStatistics';
import { useGroupStatistics } from './useStatistics';

const PERSON_SIZE = 36;

/** Extra information about the matches below it, so while it loads or fails nothing is shown. */
export function GroupResults({ groupId }: { groupId: number }) {
  const { data: statistics } = useGroupStatistics(groupId);

  if (!statistics || statistics.match_count === 0) {
    return null;
  }
  return (
    <PageSection title="Resultados del grupo">
      <ResponsiveGrid columnSpans={{ xs: 6 }}>
        <StatTile label="Partidas" value={String(statistics.match_count)} />
        <StatTile label="Tiempo jugado" value={formatPlayingTime(statistics.minutes_played)} />
      </ResponsiveGrid>
      {statistics.players.length > 0 ? (
        <RankedList
          label="Quién ganó más"
          items={statistics.players.map((player, index) => ({
            // Two guests can share a name.
            key: `${player.name}-${String(index)}`,
            name: player.name,
            detail: `Ganó ${formatWinCount(player)}`,
            value: formatWinPercentage(player),
            illustration: <MeepleRow colors={[getPieceColor(player.name)]} size={PERSON_SIZE} />,
          }))}
        />
      ) : null}
    </PageSection>
  );
}
