import AddIcon from '@mui/icons-material/Add';
import BarChartIcon from '@mui/icons-material/BarChart';
import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import EventIcon from '@mui/icons-material/Event';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';

import { EntityCard } from '../components/EntityCard';
import { MeepleRow } from '../components/MeepleRow';
import { PageContainer } from '../components/PageContainer';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { ConfirmationsNotice } from '../features/bgg/ConfirmationsNotice';
import { RecentMatches } from '../features/matches/RecentMatches';
import { StatisticsSummary } from '../features/statistics/StatisticsSummary';
import { getPieceColorAt, TEXT_ON_PIECE_COLOR } from '../theme/pieceColors';

const SHORTCUT_ICON_SIZE = 48;
/** On phones they must fit next to the button. */
const MEEPLE_SIZE = { xs: 40, sm: 72 };
const MEEPLE_COLORS = [0, 1, 2].map(getPieceColorAt);

const SHORTCUTS = [
  {
    title: 'Añadir un juego',
    detail: 'A tu colección o a tus deseos.',
    path: ROUTE_PATHS.addGame,
    Icon: AddIcon,
  },
  {
    title: 'Tus partidas',
    detail: 'Qué jugaste, con quién y quién ganó.',
    path: ROUTE_PATHS.matches,
    Icon: EventIcon,
  },
  {
    title: 'Rankings',
    detail: 'Los juegos mejor valorados, por ti y por los demás.',
    path: ROUTE_PATHS.rankings,
    Icon: EmojiEventsIcon,
  },
  {
    title: 'Estadísticas y logros',
    detail: 'Tus victorias, tus rachas y lo que más juegas.',
    path: ROUTE_PATHS.statistics,
    Icon: BarChartIcon,
  },
] as const;

function Welcome({ username }: { username: string | undefined }) {
  return (
    <Box sx={{ position: 'relative', paddingTop: { xs: 1, md: 3 }, paddingBottom: 4 }}>
      <Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
        Hola, {username}
      </Typography>
      <Typography component="p" variant="h1" sx={{ marginTop: 0.5, marginBottom: 3 }}>
        ¿Qué jugamos hoy?
      </Typography>
      <Button
        component={Link}
        to={ROUTE_PATHS.suggestions}
        variant="contained"
        color="secondary"
        size="large"
        startIcon={<CasinoIcon />}
      >
        Elegir un juego
      </Button>
      {/* They stand on the edge of the banner. */}
      <Box sx={{ position: 'absolute', right: 0, bottom: { xs: -4, sm: -7 }, display: 'flex' }}>
        <MeepleRow colors={MEEPLE_COLORS} size={MEEPLE_SIZE} />
      </Box>
    </Box>
  );
}

export function HomePage() {
  const { data: user } = useCurrentUser();

  return (
    <PageContainer title={APP_NAME} banner={<Welcome username={user?.username} />}>
      <ConfirmationsNotice />
      <RecentMatches />
      <Stack sx={{ marginBottom: 4 }}>
        <ResponsiveGrid columnSpans={{ xs: 12, sm: 6 }}>
          {SHORTCUTS.map(({ title, detail, path, Icon }, position) => (
            <EntityCard
              key={path}
              title={title}
              subtitle={detail}
              to={path}
              illustration={
                <Avatar
                  variant="rounded"
                  sx={{
                    width: SHORTCUT_ICON_SIZE,
                    height: SHORTCUT_ICON_SIZE,
                    backgroundColor: getPieceColorAt(position),
                    color: TEXT_ON_PIECE_COLOR,
                  }}
                >
                  <Icon />
                </Avatar>
              }
            />
          ))}
        </ResponsiveGrid>
      </Stack>
      <StatisticsSummary />
    </PageContainer>
  );
}
