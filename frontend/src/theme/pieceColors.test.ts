import { getContrastRatio } from '@mui/material/styles';
import { describe, expect, it } from 'vitest';

import { darkPalette, lightPalette } from './palettes';
import { getPieceColor, getPieceColorAt, PIECE_COLORS, TEXT_ON_PIECE_COLOR } from './pieceColors';

const MINIMUM_CONTRAST_OF_DRAWINGS = 3;

describe('piece colors', () => {
  it.each(PIECE_COLORS)('%s stands out on every background and under big letters', (color) => {
    const surfaces = [
      lightPalette.background.default,
      lightPalette.background.paper,
      darkPalette.background.default,
      darkPalette.background.paper,
      TEXT_ON_PIECE_COLOR,
    ];

    for (const surface of surfaces) {
      expect(getContrastRatio(color, surface)).toBeGreaterThanOrEqual(MINIMUM_CONTRAST_OF_DRAWINGS);
    }
  });

  it('gives the same color to the same name, whatever its capitals and spaces', () => {
    expect(getPieceColor(' Erik ')).toBe(getPieceColor('erik'));
  });

  it('gives the same color however the device writes the accents', () => {
    expect(getPieceColor('José'.normalize('NFD'))).toBe(getPieceColor('José'.normalize('NFC')));
  });

  it.each(['', ' ', 'á', '🎲', 'a'.repeat(200)])('has a color for "%s"', (name) => {
    expect(PIECE_COLORS).toContain(getPieceColor(name));
  });

  it('tells apart names that only change a little', () => {
    expect(getPieceColor('ana')).not.toBe(getPieceColor('anb'));
  });

  it('starts again after the last color', () => {
    expect(getPieceColorAt(PIECE_COLORS.length)).toBe(PIECE_COLORS[0]);
  });
});
