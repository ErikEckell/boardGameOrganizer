import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { EntityCard } from '../../components/EntityCard';
import { formatGameDetails } from './formatGameDetails';
import type { GameSummary } from './gameTypes';

interface SimilarGamesListProps {
  name: string;
  similarGames: readonly GameSummary[];
  isSaving: boolean;
  onSameGame: (game: GameSummary) => void;
  onDifferentGame: () => void;
}

/** Games of the catalog that could be the one the person is adding. */
export function SimilarGamesList({
  name,
  similarGames,
  isSaving,
  onSameGame,
  onDifferentGame,
}: SimilarGamesListProps) {
  return (
    <>
      <Typography color="textSecondary">
        Ya hay juegos con un nombre parecido a “{name}”.
      </Typography>
      {similarGames.map((game) => (
        <EntityCard
          key={game.id}
          title={game.name}
          subtitle={game.year_published === null ? null : String(game.year_published)}
          details={formatGameDetails(game)}
          imageUrl={game.thumbnail_url}
          actions={
            <Button
              color="secondary"
              disabled={isSaving}
              aria-label={`Es este: ${game.name}`}
              onClick={() => {
                onSameGame(game);
              }}
            >
              Es este
            </Button>
          }
        />
      ))}
      <Button variant="contained" loading={isSaving} onClick={onDifferentGame}>
        Ninguno, es otro juego
      </Button>
    </>
  );
}
