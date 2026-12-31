/** Like the wooden pieces of a game. They stand out on the light and on the dark background. */
export const PIECE_COLORS = [
  '#C24E77',
  '#2F8C86',
  '#A9761A',
  '#5577C0',
  '#8A60B0',
  '#C05F38',
  '#5C8A3C',
  '#6B7785',
] as const;
export const TEXT_ON_PIECE_COLOR = '#FFFFFF';

const HASH_MULTIPLIER = 31;
/** Keeps the number small enough to be exact. */
const HASH_LIMIT = 1_000_003;

export function getPieceColorAt(position: number): string {
  return PIECE_COLORS[position % PIECE_COLORS.length] ?? PIECE_COLORS[0];
}

/** The same name always gets the same color, on any device and without saving it. */
export function getPieceColor(name: string): string {
  const hash = Array.from(name.normalize().trim().toLocaleLowerCase('es')).reduce(
    (total, character) => (total * HASH_MULTIPLIER + (character.codePointAt(0) ?? 0)) % HASH_LIMIT,
    0,
  );
  return getPieceColorAt(hash);
}
