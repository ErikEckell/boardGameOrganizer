import { EntityCard } from '../../components/EntityCard';
import { useCurrentUser } from '../auth/useCurrentUser';
import { FavoriteButton } from './FavoriteButton';
import { formatGameDetails } from './formatGameDetails';
import { getGamePath } from './gameLinks';
import type { GameSummary } from './gameTypes';

interface GameCardProps {
  game: GameSummary;
  /** Something about the game that only matters where the card is shown. */
  extraDetails?: readonly string[];
}

export function GameCard({ game, extraDetails = [] }: GameCardProps) {
  const { data: user } = useCurrentUser();

  return (
    <EntityCard
      title={game.name}
      subtitle={game.year_published === null ? null : String(game.year_published)}
      details={[...formatGameDetails(game), ...extraDetails]}
      imageUrl={game.thumbnail_url}
      to={getGamePath(game.id)}
      actions={user ? <FavoriteButton game={game} /> : null}
    />
  );
}
