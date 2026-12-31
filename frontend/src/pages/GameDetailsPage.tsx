import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import EventIcon from '@mui/icons-material/Event';
import ExtensionIcon from '@mui/icons-material/Extension';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import GroupsIcon from '@mui/icons-material/Groups';
import InfoIcon from '@mui/icons-material/InfoOutlined';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import ScheduleIcon from '@mui/icons-material/Schedule';
import StarIcon from '@mui/icons-material/Star';
import StarBorderIcon from '@mui/icons-material/StarBorder';
import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { CoverImage } from '../components/CoverImage';
import { type Fact, FactList } from '../components/FactList';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { TextLink } from '../components/TextLink';
import { BggInformation } from '../features/bgg/BggInformation';
import { BggLinkButtons } from '../features/bgg/BggLinkButtons';
import { formatBggDetails } from '../features/bgg/formatBggDetails';
import {
  EXPANSION_LABEL,
  formatPlayerRange,
  formatPlayingTimeRange,
  MATCH_MODE_LABELS,
} from '../features/games/formatGameDetails';
import { GameCard } from '../features/games/GameCard';
import { getEditGamePath, getGamePath } from '../features/games/gameLinks';
import { GAME_LIST_LABELS, getGameListPath } from '../features/games/gameLists';
import type { GameDetails, GameList } from '../features/games/gameTypes';
import { useChangeGameList } from '../features/games/useGameMutations';
import { useGame } from '../features/games/useGames';
import { getRecordGameMatchPath } from '../features/matches/matchLinks';
import { MatchList } from '../features/matches/MatchList';
import { GameReviewsSection } from '../features/reviews/GameReviewsSection';
import { GameResults } from '../features/statistics/GameResults';
import { useNumericParameter } from '../routes/useNumericParameter';

const COVER_SIZE = 128;

interface ListOption {
  gameList: GameList;
  label: string;
  isIncluded: boolean;
  includedIcon: ReactNode;
  excludedIcon: ReactNode;
}

function listGameFacts(game: GameDetails): Fact[] {
  return [
    game.year_published === null ? null : { Icon: EventIcon, text: String(game.year_published) },
    { Icon: GroupsIcon, text: formatPlayerRange(game) },
    { Icon: ScheduleIcon, text: formatPlayingTimeRange(game) },
    { Icon: CasinoIcon, text: MATCH_MODE_LABELS[game.default_match_mode] },
    game.is_expansion ? { Icon: ExtensionIcon, text: EXPANSION_LABEL } : null,
    ...formatBggDetails(game).map((text) => ({ Icon: InfoIcon, text })),
  ].filter((fact): fact is Fact => fact !== null && fact.text !== null);
}

function GameListButtons({ game }: { game: GameDetails }) {
  const changeList = useChangeGameList();
  const options: ListOption[] = [
    {
      gameList: 'collection',
      label: 'Lo tengo',
      isIncluded: game.is_in_collection,
      includedIcon: <CheckCircleIcon />,
      excludedIcon: <RadioButtonUncheckedIcon />,
    },
    {
      gameList: 'wishlist',
      label: 'Lo quiero',
      isIncluded: game.is_in_wishlist,
      includedIcon: <StarIcon />,
      excludedIcon: <StarBorderIcon />,
    },
    {
      gameList: 'favorites',
      label: 'Favorito',
      isIncluded: game.is_favorite,
      includedIcon: <FavoriteIcon />,
      excludedIcon: <FavoriteBorderIcon />,
    },
  ];

  // A game that is already owned is no longer wished.
  const visibleOptions = options.filter(
    ({ gameList }) => gameList !== 'wishlist' || !game.is_in_collection,
  );

  const includedLists = options.filter(({ isIncluded }) => isIncluded);

  return (
    <Stack spacing={1} sx={{ marginBottom: 3 }}>
      {changeList.isError ? (
        <Alert severity="error">{getErrorMessage(changeList.error)}</Alert>
      ) : null}
      <ResponsiveGrid
        columnSpans={visibleOptions.length === 2 ? { xs: 6, md: 3 } : { xs: 12, sm: 4 }}
      >
        {visibleOptions.map(({ gameList, label, isIncluded, includedIcon, excludedIcon }) => (
          <Button
            key={gameList}
            fullWidth
            variant={isIncluded ? 'contained' : 'outlined'}
            color={isIncluded ? 'primary' : 'secondary'}
            startIcon={isIncluded ? includedIcon : excludedIcon}
            aria-pressed={isIncluded}
            disabled={changeList.isPending}
            onClick={() => {
              changeList.mutate({ gameId: game.id, gameList, isIncluded: !isIncluded });
            }}
          >
            {label}
          </Button>
        ))}
      </ResponsiveGrid>
      <Stack
        role="status"
        direction="row"
        sx={{ flexWrap: 'wrap', alignItems: 'center', columnGap: 1.5 }}
      >
        <Typography color="textSecondary" sx={{ paddingY: 1.25 }}>
          {includedLists.length > 0 ? 'Guardado en' : 'Aún no está en ninguna de tus listas.'}
        </Typography>
        {includedLists.map(({ gameList }) => (
          <TextLink key={gameList} to={getGameListPath(gameList)}>
            {GAME_LIST_LABELS[gameList]}
          </TextLink>
        ))}
      </Stack>
    </Stack>
  );
}

export function GameDetailsPage() {
  const navigate = useNavigate();
  const gameId = useNumericParameter('gameId');
  const gameQuery = useGame(gameId);
  const game = gameQuery.data;

  return (
    <PageContainer
      title={game?.name ?? 'Juego'}
      action={
        game?.can_edit ? (
          <Button component={Link} to={getEditGamePath(gameId)} color="inherit">
            Editar
          </Button>
        ) : null
      }
    >
      <QueryStateBoundary
        query={gameQuery}
        loadingLabel="Cargando el juego"
        errorMessage={getErrorMessage(gameQuery.error)}
      >
        {(loadedGame) => (
          <>
            <Stack direction="row" spacing={2} sx={{ marginBottom: 3 }}>
              <CoverImage
                name={loadedGame.name}
                imageUrl={loadedGame.cover_image_url ?? loadedGame.thumbnail_url}
                size={COVER_SIZE}
              />
              <FactList facts={listGameFacts(loadedGame)} />
            </Stack>
            <GameListButtons game={loadedGame} />
            <BggInformation game={loadedGame} />
            {loadedGame.can_link || loadedGame.can_undo_link ? (
              <Stack sx={{ marginBottom: 4 }}>
                <BggLinkButtons
                  game={loadedGame}
                  onLinked={({ id }) => {
                    void navigate(getGamePath(id), { replace: true });
                  }}
                />
              </Stack>
            ) : null}
            {loadedGame.base_games.length > 0 ? (
              <PageSection title="Es una expansión de">
                <ResponsiveGrid>
                  {loadedGame.base_games.map((baseGame) => (
                    <GameCard key={baseGame.id} game={baseGame} />
                  ))}
                </ResponsiveGrid>
              </PageSection>
            ) : null}
            {loadedGame.expansions.length > 0 ? (
              <PageSection title="Expansiones">
                <ResponsiveGrid>
                  {loadedGame.expansions.map((expansion) => (
                    <GameCard key={expansion.id} game={expansion} />
                  ))}
                </ResponsiveGrid>
              </PageSection>
            ) : null}
            <GameReviewsSection gameId={gameId} />
            <PageSection title="Partidas">
              <GameResults gameId={gameId} />
              {loadedGame.is_in_collection ? (
                <Button
                  component={Link}
                  to={getRecordGameMatchPath(gameId)}
                  variant="outlined"
                  color="secondary"
                  sx={{ alignSelf: { md: 'start' } }}
                >
                  Registrar partida
                </Button>
              ) : null}
              <MatchList
                filters={{ gameId }}
                emptyState={
                  <Typography color="textSecondary">Aún no hay partidas de este juego.</Typography>
                }
              />
            </PageSection>
          </>
        )}
      </QueryStateBoundary>
    </PageContainer>
  );
}
