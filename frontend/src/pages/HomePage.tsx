import AddIcon from '@mui/icons-material/Add';
import BarChartIcon from '@mui/icons-material/BarChart';
import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EventIcon from '@mui/icons-material/Event';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import StarIcon from '@mui/icons-material/Star';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useTheme } from '@mui/material/styles';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Link } from 'react-router';

import { EntityCard } from '../components/EntityCard';
import { MeepleRow } from '../components/MeepleRow';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { type ColumnSpans, ResponsiveGrid } from '../components/ResponsiveGrid';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { ConfirmationsNotice } from '../features/bgg/ConfirmationsNotice';
import { GAME_LIST_LABELS, getGameListPath } from '../features/games/gameLists';
import { RecentMatches } from '../features/matches/RecentMatches';
import { StatisticsSummary } from '../features/statistics/StatisticsSummary';
import { getPieceColorAt, TEXT_ON_PIECE_COLOR } from '../theme/pieceColors';

const SHORTCUT_ICON_SIZE = 48;
/** On phones they must fit next to the button. */
const MEEPLE_SIZE = { xs: 40, sm: 72 };
const MEEPLE_COLORS = [0, 1, 2].map(getPieceColorAt);

interface Shortcut {
  title: string;
  detail: string;
  path: string;
  Icon: typeof AddIcon;
}

/** Their icons are the ones of the buttons that save a game in each list. */
const GAME_LIST_SHORTCUTS: readonly Shortcut[] = [
  {
    title: GAME_LIST_LABELS.collection,
    detail: 'Los que tienes.',
    path: getGameListPath('collection'),
    Icon: CheckCircleIcon,
  },
  {
    title: GAME_LIST_LABELS.wishlist,
    detail: 'Los que quieres tener.',
    path: getGameListPath('wishlist'),
    Icon: StarIcon,
  },
];

const SHORTCUTS: readonly Shortcut[] = [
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
];

interface ShortcutGridProps {
  shortcuts: readonly Shortcut[];
  columnSpans: ColumnSpans;
  coverPosition?: 'start' | 'top';
  /** So two groups of shortcuts do not repeat colors. */
  firstColorPosition?: number;
}

function ShortcutGrid({
  shortcuts,
  columnSpans,
  coverPosition = 'start',
  firstColorPosition = 0,
}: ShortcutGridProps) {
  return (
    <ResponsiveGrid columnSpans={columnSpans}>
      {shortcuts.map(({ title, detail, path, Icon }, position) => (
        <EntityCard
          key={path}
          title={title}
          subtitle={detail}
          to={path}
          coverPosition={coverPosition}
          illustration={
            <Avatar
              variant="rounded"
              sx={{
                width: SHORTCUT_ICON_SIZE,
                height: SHORTCUT_ICON_SIZE,
                backgroundColor: getPieceColorAt(firstColorPosition + position),
                color: TEXT_ON_PIECE_COLOR,
              }}
            >
              <Icon />
            </Avatar>
          }
        />
      ))}
    </ResponsiveGrid>
  );
}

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
  const theme = useTheme();
  const isWideScreen = useMediaQuery(theme.breakpoints.up('sm'));

  return (
    <PageContainer title={APP_NAME} banner={<Welcome username={user?.username} />}>
      <ConfirmationsNotice />
      <PageSection
        title="Tus juegos"
        action={
          <Button
            component={Link}
            to={ROUTE_PATHS.addGame}
            variant="outlined"
            color="secondary"
            startIcon={<AddIcon />}
            sx={{ flexShrink: 0 }}
          >
            Añadir un juego
          </Button>
        }
      >
        <ShortcutGrid
          shortcuts={GAME_LIST_SHORTCUTS}
          columnSpans={{ xs: 6 }}
          coverPosition={isWideScreen ? 'start' : 'top'}
        />
      </PageSection>
      <RecentMatches />
      <Stack sx={{ marginBottom: 4 }}>
        <ShortcutGrid
          shortcuts={SHORTCUTS}
          columnSpans={{ xs: 12, md: 4 }}
          firstColorPosition={GAME_LIST_SHORTCUTS.length}
        />
      </Stack>
      <StatisticsSummary />
    </PageContainer>
  );
}
