import Typography from '@mui/material/Typography';

import { EntityCard } from '../../components/EntityCard';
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
  return (
    <EntityCard
      title={game.name}
      subtitle={game.year_published === null ? null : String(game.year_published)}
      details={formatGameDetails(game)}
      imageUrl={game.thumbnail_url}
      to={getGamePath(game.id)}
      cornerAction={<FavoriteButton game={game} />}
    >
      {extraDetails.map((detail) => (
        <Typography key={detail} variant="body2">
          {detail}
        </Typography>
      ))}
    </EntityCard>
  );
}
