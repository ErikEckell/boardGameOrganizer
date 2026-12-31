import type { GameDetails, GameSummary } from '../features/games/gameTypes';

/** A game about which only its name is known. */
export function buildGame(changes: Partial<GameSummary> = {}): GameSummary {
  return {
    id: 1,
    name: 'Azul',
    year_published: null,
    minimum_players: null,
    maximum_players: null,
    minimum_playing_minutes: null,
    maximum_playing_minutes: null,
    default_match_mode: 'competitive',
    is_expansion: false,
    is_in_collection: false,
    is_favorite: false,
    is_in_wishlist: false,
    ...changes,
  };
}

export function buildGameDetails(changes: Partial<GameDetails> = {}): GameDetails {
  return { ...buildGame(), base_games: [], expansions: [], can_edit: false, ...changes };
}
