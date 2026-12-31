import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import IconButton from '@mui/material/IconButton';

import type { GameSummary } from './gameTypes';
import { useChangeGameList } from './useGameMutations';

/** Changes at once. If saving fails, it goes back to how it was. */
export function FavoriteButton({ game }: { game: GameSummary }) {
  const changeList = useChangeGameList();
  const isFavorite = changeList.isPending ? changeList.variables.isIncluded : game.is_favorite;

  return (
    <IconButton
      color="secondary"
      aria-label={`${game.name}: favorito`}
      aria-pressed={isFavorite}
      onClick={() => {
        changeList.mutate({ gameId: game.id, gameList: 'favorites', isIncluded: !isFavorite });
      }}
    >
      {isFavorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
    </IconButton>
  );
}
