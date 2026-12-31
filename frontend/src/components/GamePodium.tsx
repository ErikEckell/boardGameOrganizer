import Box from '@mui/material/Box';
import { keyframes } from '@mui/material/styles';

import { getPieceColorAt, TEXT_ON_PIECE_COLOR } from '../theme/pieceColors';
import { MeepleIcon } from './MeepleIcon';

const DRAWING_WIDTH = 360;
const DRAWING_HEIGHT = 280;
const BOX_CORNER_RADIUS = 5;
const EMBLEM_SIZE = 12;
const EMBLEM_MARGIN = 12;
const TITLE_HEIGHT = 5;
const TITLE_SHARE_OF_WIDTH = 0.4;
/** The figure touches the box instead of floating over it. */
const STANDING_OVERLAP = 2;

const land = keyframes`
  0% { opacity: 0; transform: translateY(-36px) }
  60% { opacity: 1; transform: translateY(0) }
  80% { transform: translateY(-7px) }
  100% { transform: translateY(0) }
`;

interface GameBox {
  color: string;
  width: number;
  height: number;
  /** A pile made by hand is never perfectly straight. */
  shift: number;
}

interface Pile {
  center: number;
  /** From the table up. */
  boxes: readonly GameBox[];
  meepleSize: number;
  meepleColor: string;
  /** As in a real podium, the winner arrives last. */
  delayMilliseconds: number;
}

const PILES: readonly Pile[] = [
  {
    center: 62,
    boxes: [
      { color: getPieceColorAt(4), width: 112, height: 34, shift: 0 },
      { color: getPieceColorAt(6), width: 100, height: 26, shift: 3 },
      { color: getPieceColorAt(5), width: 106, height: 30, shift: -2 },
    ],
    meepleSize: 78,
    meepleColor: getPieceColorAt(1),
    delayMilliseconds: 350,
  },
  {
    center: 180,
    boxes: [
      { color: getPieceColorAt(5), width: 114, height: 34, shift: 0 },
      { color: getPieceColorAt(1), width: 104, height: 28, shift: -4 },
      { color: getPieceColorAt(3), width: 110, height: 32, shift: 2 },
      { color: getPieceColorAt(2), width: 98, height: 26, shift: -1 },
      { color: getPieceColorAt(4), width: 106, height: 30, shift: 3 },
    ],
    meepleSize: 98,
    meepleColor: 'text.primary',
    delayMilliseconds: 700,
  },
  {
    center: 298,
    boxes: [
      { color: getPieceColorAt(3), width: 110, height: 34, shift: 0 },
      { color: getPieceColorAt(2), width: 102, height: 28, shift: -3 },
    ],
    meepleSize: 78,
    meepleColor: getPieceColorAt(4),
    delayMilliseconds: 0,
  },
];

function getPileHeight(boxes: readonly GameBox[]): number {
  return boxes.reduce((total, { height }) => total + height, 0);
}

/** Decorative: three players stand on piles of games, and the highest one won. */
export function GamePodium() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox={`0 0 ${String(DRAWING_WIDTH)} ${String(DRAWING_HEIGHT)}`}
      preserveAspectRatio="xMidYMax meet"
      sx={{ display: 'block', width: '100%', height: '100%', overflow: 'visible' }}
    >
      {PILES.map(({ center, boxes, meepleSize, meepleColor, delayMilliseconds }) => (
        <g key={center}>
          {boxes.map(({ color, width, height, shift }, position) => {
            const left = center + shift - width / 2;
            const top = DRAWING_HEIGHT - getPileHeight(boxes.slice(0, position + 1));
            const middle = top + height / 2;
            return (
              <g key={color}>
                <rect
                  x={left}
                  y={top}
                  width={width}
                  height={height}
                  rx={BOX_CORNER_RADIUS}
                  fill={color}
                />
                <g fill={TEXT_ON_PIECE_COLOR} opacity={0.8}>
                  <rect
                    x={left + EMBLEM_MARGIN}
                    y={middle - EMBLEM_SIZE / 2}
                    width={EMBLEM_SIZE}
                    height={EMBLEM_SIZE}
                    rx={EMBLEM_SIZE / 4}
                  />
                  <rect
                    x={left + 2 * EMBLEM_MARGIN + EMBLEM_SIZE}
                    y={middle - TITLE_HEIGHT / 2}
                    width={width * TITLE_SHARE_OF_WIDTH}
                    height={TITLE_HEIGHT}
                    rx={TITLE_HEIGHT / 2}
                  />
                </g>
              </g>
            );
          })}
          <Box
            component="g"
            sx={{
              '@media (prefers-reduced-motion: no-preference)': {
                animation: `${land} 520ms ease-out ${String(delayMilliseconds)}ms backwards`,
              },
            }}
          >
            <MeepleIcon
              x={center - meepleSize / 2}
              y={DRAWING_HEIGHT - getPileHeight(boxes) - meepleSize + STANDING_OVERLAP}
              // Inside a drawing, browsers ignore the size that the icon has in its styles.
              width={meepleSize}
              height={meepleSize}
              sx={{ color: meepleColor }}
            />
          </Box>
        </g>
      ))}
    </Box>
  );
}
