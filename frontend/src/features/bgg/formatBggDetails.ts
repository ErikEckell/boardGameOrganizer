import type { GameDetails } from '../games/gameTypes';

const MAXIMUM_COMPLEXITY = 5;
const MAXIMUM_BGG_RATING = 10;

const oneDecimalFormatter = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });

/** Only what BoardGameGeek knows about the game. */
export function formatBggDetails(game: GameDetails): string[] {
  return [
    game.minimum_age === null
      ? null
      : `Desde ${String(game.minimum_age)} ${game.minimum_age === 1 ? 'año' : 'años'}`,
    game.complexity_weight === null
      ? null
      : `Dificultad: ${oneDecimalFormatter.format(game.complexity_weight)} de ${String(MAXIMUM_COMPLEXITY)}`,
    game.bgg_average_rating === null
      ? null
      : `Nota media en BoardGameGeek: ${oneDecimalFormatter.format(game.bgg_average_rating)} de ${String(MAXIMUM_BGG_RATING)}`,
  ].filter((detail) => detail !== null);
}
