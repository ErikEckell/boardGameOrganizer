import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link, useSearchParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { CoverImage } from '../components/CoverImage';
import { EmptyState } from '../components/EmptyState';
import { EntityCard } from '../components/EntityCard';
import { MeepleRow } from '../components/MeepleRow';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { RankedList } from '../components/RankedList';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { SelectField } from '../components/SelectField';
import { StatTile } from '../components/StatTile';
import { ROUTE_PATHS } from '../constants/routePaths';
import { getGamePath } from '../features/games/gameLinks';
import { Achievements } from '../features/statistics/Achievements';
import {
  formatMatchCount,
  formatMonth,
  formatPlayingTime,
  formatWinCount,
  formatWinPercentage,
} from '../features/statistics/formatStatistics';
import type { PersonalStatistics } from '../features/statistics/statisticsTypes';
import { usePersonalStatistics } from '../features/statistics/useStatistics';
import { parseId } from '../routes/useNumericParameter';
import { getPieceColor } from '../theme/pieceColors';

const COVER_SIZE = 44;
const PERSON_SIZE = 36;
const YEAR_FIELD_WIDTH_PIXELS = 280;
const YEAR_PARAMETER = 'year';
const ALL_YEARS = 'all';
const VISIBLE_UNPLAYED_GAMES = 10;

function StatisticsDetails({ statistics }: { statistics: PersonalStatistics }) {
  const { competitive, cooperative } = statistics;
  const unplayedGames = statistics.unplayed_games;
  const busiestMonth = statistics.busiest_month;
  return (
    <>
      <PageSection title="En resumen">
        <ResponsiveGrid columnSpans={{ xs: 6, md: 4 }}>
          <StatTile
            label="Partidas"
            value={String(statistics.match_count)}
            detail={
              busiestMonth === null ? undefined : `Jugaste más en ${formatMonth(busiestMonth)}`
            }
          />
          <StatTile label="Juegos distintos" value={String(statistics.distinct_game_count)} />
          <StatTile
            label="Tiempo jugado"
            value={formatPlayingTime(statistics.minutes_played)}
            detail="Según las partidas con duración"
          />
          <StatTile
            label="Victorias"
            value={formatWinPercentage(competitive)}
            detail={formatWinCount(competitive)}
          />
          <StatTile
            label="Victorias cooperativas"
            value={formatWinPercentage(cooperative)}
            detail={formatWinCount(cooperative)}
          />
          <StatTile
            label="Mejor racha"
            value={String(statistics.best_win_streak)}
            detail={`Ahora llevas ${String(statistics.current_win_streak)}`}
          />
        </ResponsiveGrid>
      </PageSection>
      <PageSection title="Lo que más juegas">
        <RankedList
          label="Juegos más jugados"
          items={statistics.most_played_games.map(({ game, match_count, win_count }) => ({
            key: game.id,
            name: game.name,
            detail: `Ganaste ${String(win_count)}`,
            value: formatMatchCount(match_count),
            to: getGamePath(game.id),
            illustration: (
              <CoverImage name={game.name} imageUrl={game.thumbnail_url} size={COVER_SIZE} />
            ),
          }))}
        />
      </PageSection>
      {statistics.frequent_companions.length > 0 ? (
        <PageSection title="Con quién más juegas">
          <RankedList
            label="Compañeros frecuentes"
            items={statistics.frequent_companions.map(({ name, match_count }, index) => ({
              // Two guests can share a name.
              key: `${name}-${String(index)}`,
              name,
              value: formatMatchCount(match_count),
              illustration: <MeepleRow colors={[getPieceColor(name)]} size={PERSON_SIZE} />,
            }))}
          />
        </PageSection>
      ) : null}
      {unplayedGames.length > 0 ? (
        <PageSection title="Juegos sin estrenar">
          <Typography color="textSecondary">
            {unplayedGames.length === 1
              ? 'Tienes 1 juego que aún no has jugado.'
              : `Tienes ${String(unplayedGames.length)} juegos que aún no has jugado.`}
          </Typography>
          <ResponsiveGrid>
            {unplayedGames.slice(0, VISIBLE_UNPLAYED_GAMES).map(({ id, name, thumbnail_url }) => (
              <EntityCard key={id} title={name} imageUrl={thumbnail_url} to={getGamePath(id)} />
            ))}
          </ResponsiveGrid>
        </PageSection>
      ) : null}
    </>
  );
}

/** With a year chosen, it is the summary of that year. */
export function StatisticsPage() {
  const [searchParameters, setSearchParameters] = useSearchParams();
  const year = parseId(searchParameters.get(YEAR_PARAMETER) ?? '') || null;
  const statisticsQuery = usePersonalStatistics({ year });

  return (
    <PageContainer title={year === null ? 'Tus estadísticas' : `Tu ${String(year)}`}>
      <QueryStateBoundary
        query={statisticsQuery}
        loadingLabel="Cargando las estadísticas"
        errorMessage={getErrorMessage(statisticsQuery.error)}
      >
        {(statistics) => {
          const years = [...new Set([...statistics.years, ...(year === null ? [] : [year])])];
          return (
            <>
              {years.length > 0 ? (
                <Box sx={{ maxWidth: YEAR_FIELD_WIDTH_PIXELS, marginBottom: 3 }}>
                  <SelectField
                    label="Año"
                    options={[
                      { value: ALL_YEARS, label: 'Desde siempre' },
                      ...years.map((option) => ({
                        value: String(option),
                        label: String(option),
                      })),
                    ]}
                    value={year === null ? ALL_YEARS : String(year)}
                    onChange={(selectedYear) => {
                      setSearchParameters(
                        selectedYear === ALL_YEARS ? {} : { [YEAR_PARAMETER]: selectedYear },
                        { replace: true },
                      );
                    }}
                  />
                </Box>
              ) : null}
              {statistics.match_count === 0 ? (
                <EmptyState
                  title={
                    year === null
                      ? 'Aún no has jugado partidas'
                      : `No jugaste partidas en ${String(year)}`
                  }
                  description="Tus estadísticas aparecerán cuando registres una."
                  action={
                    <Button component={Link} to={ROUTE_PATHS.recordMatch} variant="contained">
                      Registrar partida
                    </Button>
                  }
                />
              ) : (
                <StatisticsDetails statistics={statistics} />
              )}
            </>
          );
        }}
      </QueryStateBoundary>
      {year === null ? <Achievements /> : null}
    </PageContainer>
  );
}
