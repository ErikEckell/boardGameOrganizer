import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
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
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { BggInformation } from '../features/bgg/BggInformation';
import { BggLinkButtons } from '../features/bgg/BggLinkButtons';
import { formatBggDetails } from '../features/bgg/formatBggDetails';
import { formatGameDetails } from '../features/games/formatGameDetails';
import { GameCard } from '../features/games/GameCard';
import { getEditGamePath, getGamePath } from '../features/games/gameLinks';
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
      gameList: 'favorites',
      label: 'Favorito',
      isIncluded: game.is_favorite,
      includedIcon: <FavoriteIcon />,
      excludedIcon: <FavoriteBorderIcon />,
    },
    {
      gameList: 'wishlist',
      label: 'Lo quiero',
      isIncluded: game.is_in_wishlist,
      includedIcon: <StarIcon />,
      excludedIcon: <StarBorderIcon />,
    },
  ];

  return (
    <Stack spacing={2} sx={{ marginBottom: 4 }}>
      {changeList.isError ? (
        <Alert severity="error">{getErrorMessage(changeList.error)}</Alert>
      ) : null}
      <ResponsiveGrid columnSpans={{ xs: 12, sm: 4 }}>
        {options
          // A game that is already owned is no longer wished.
          .filter(({ gameList }) => gameList !== 'wishlist' || !game.is_in_collection)
          .map(({ gameList, label, isIncluded, includedIcon, excludedIcon }) => (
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
    </Stack>
  );
}

export function GameDetailsPage() {
  const navigate = useNavigate();
  const gameId = useNumericParameter('gameId');
  const gameQuery = useGame(gameId);
  const { data: user } = useCurrentUser();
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
                imageUrl={loadedGame.cover_image_url ?? loadedGame.thumbnail_url}
                size={COVER_SIZE}
              />
              <Stack spacing={0.5} sx={{ minWidth: 0 }}>
                {loadedGame.year_published === null ? null : (
                  <Typography color="textSecondary">{loadedGame.year_published}</Typography>
                )}
                {[...formatGameDetails(loadedGame), ...formatBggDetails(loadedGame)].map(
                  (detail) => (
                    <Typography key={detail}>{detail}</Typography>
                  ),
                )}
              </Stack>
            </Stack>
            {user ? <GameListButtons game={loadedGame} /> : null}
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
            {user ? <GameReviewsSection gameId={gameId} /> : null}
            {user ? (
              <PageSection title="Partidas">
                <GameResults gameId={gameId} />
                {loadedGame.is_in_collection ? (
                  <Button
                    component={Link}
                    to={getRecordGameMatchPath(gameId)}
                    variant="outlined"
                    color="secondary"
                  >
                    Registrar partida
                  </Button>
                ) : null}
                <MatchList
                  filters={{ gameId }}
                  emptyState={
                    <Typography color="textSecondary">
                      Aún no hay partidas de este juego.
                    </Typography>
                  }
                />
              </PageSection>
            ) : null}
          </>
        )}
      </QueryStateBoundary>
    </PageContainer>
  );
}
