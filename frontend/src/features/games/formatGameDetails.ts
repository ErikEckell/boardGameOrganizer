import type { GameDifficulty, GameSummary, MatchMode } from './gameTypes';

export const MATCH_MODE_LABELS: Record<MatchMode, string> = {
  competitive: 'Competitivo',
  cooperative: 'Cooperativo',
  team_based: 'Por equipos',
};

export const MATCH_MODE_OPTIONS: readonly { value: MatchMode; label: string }[] = [
  { value: 'competitive', label: MATCH_MODE_LABELS.competitive },
  { value: 'cooperative', label: MATCH_MODE_LABELS.cooperative },
  { value: 'team_based', label: MATCH_MODE_LABELS.team_based },
];

export const GAME_DIFFICULTY_OPTIONS: readonly { value: GameDifficulty; label: string }[] = [
  { value: 'easy', label: 'Fácil' },
  { value: 'medium', label: 'Media' },
  { value: 'hard', label: 'Difícil' },
];

/** Returns null when nothing is known, so the caller can leave the detail out. */
export function formatRange(
  minimum: number | null,
  maximum: number | null,
  singularUnit: string,
  pluralUnit: string,
): string | null {
  if (minimum === null && maximum === null) {
    return null;
  }
  if (minimum === null) {
    return `Hasta ${String(maximum)} ${maximum === 1 ? singularUnit : pluralUnit}`;
  }
  if (maximum === null) {
    return `Desde ${String(minimum)} ${minimum === 1 ? singularUnit : pluralUnit}`;
  }
  if (minimum === maximum) {
    return `${String(minimum)} ${minimum === 1 ? singularUnit : pluralUnit}`;
  }
  return `${String(minimum)} a ${String(maximum)} ${pluralUnit}`;
}

export const EXPANSION_LABEL = 'Expansión';

export function formatPlayerRange(game: GameSummary): string | null {
  return formatRange(game.minimum_players, game.maximum_players, 'jugador', 'jugadores');
}

export function formatPlayingTimeRange(game: GameSummary): string | null {
  return formatRange(
    game.minimum_playing_minutes,
    game.maximum_playing_minutes,
    'minuto',
    'minutos',
  );
}

export function formatGameDetails(game: GameSummary): string[] {
  return [
    formatPlayerRange(game),
    formatPlayingTimeRange(game),
    MATCH_MODE_LABELS[game.default_match_mode],
    game.is_expansion ? EXPANSION_LABEL : null,
  ].filter((detail) => detail !== null);
}
