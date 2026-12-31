import { PageSection } from '../../components/PageSection';
import { ResponsiveGrid } from '../../components/ResponsiveGrid';
import { StatTile } from '../../components/StatTile';
import { formatPlayingTime, formatWinCount, formatWinPercentage } from './formatStatistics';
import { usePersonalStatistics } from './useStatistics';

/** An extra on the home page, so before the first match, or if it fails, it takes no space. */
export function StatisticsSummary() {
  const { data: statistics } = usePersonalStatistics();

  if (!statistics || statistics.match_count === 0) {
    return null;
  }
  return (
    <PageSection title="Tus números">
      <ResponsiveGrid columnSpans={{ xs: 6, md: 3 }}>
        <StatTile label="Partidas" value={String(statistics.match_count)} />
        <StatTile
          label="Victorias"
          value={formatWinPercentage(statistics.competitive)}
          detail={formatWinCount(statistics.competitive)}
        />
        <StatTile
          label="Mejor racha"
          value={String(statistics.best_win_streak)}
          detail={`Ahora llevas ${String(statistics.current_win_streak)}`}
        />
        <StatTile label="Tiempo jugado" value={formatPlayingTime(statistics.minutes_played)} />
      </ResponsiveGrid>
    </PageSection>
  );
}
