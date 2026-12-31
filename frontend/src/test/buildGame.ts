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
    thumbnail_url: null,
    is_expansion: false,
    is_in_collection: false,
    is_favorite: false,
    is_in_wishlist: false,
    ...changes,
  };
}

export function buildGameDetails(changes: Partial<GameDetails> = {}): GameDetails {
  return {
    ...buildGame(),
    base_games: [],
    expansions: [],
    can_edit: false,
    can_link: false,
    can_undo_link: false,
    bgg_id: null,
    description: null,
    minimum_age: null,
    complexity_weight: null,
    bgg_average_rating: null,
    cover_image_url: null,
    mechanics: [],
    ...changes,
  };
}
