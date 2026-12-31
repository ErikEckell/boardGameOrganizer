import { EntityCard } from '../../components/EntityCard';
import { useCurrentUser } from '../auth/useCurrentUser';
import { FavoriteButton } from './FavoriteButton';
import { formatGameDetails } from './formatGameDetails';
import { getGamePath } from './gameLinks';
import type { GameSummary } from './gameTypes';

export function GameCard({ game }: { game: GameSummary }) {
  const { data: user } = useCurrentUser();

  return (
    <EntityCard
      title={game.name}
      subtitle={game.year_published === null ? null : String(game.year_published)}
      details={formatGameDetails(game)}
      to={getGamePath(game.id)}
      actions={user ? <FavoriteButton game={game} /> : null}
    />
  );
}
