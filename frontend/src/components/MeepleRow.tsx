import Stack from '@mui/material/Stack';

import { MeepleIcon } from './MeepleIcon';

const MAXIMUM_VISIBLE_MEEPLES = 6;

interface MeepleRowProps {
  /** One for each person. */
  colors: readonly string[];
  size?: number | { xs: number; sm: number };
}

/** Decorative: who they are, or how many, is always written next to it. */
export function MeepleRow({ colors, size = 24 }: MeepleRowProps) {
  return (
    <Stack direction="row" aria-hidden sx={{ flexShrink: 0 }}>
      {colors.slice(0, MAXIMUM_VISIBLE_MEEPLES).map((color, position) => (
        <MeepleIcon key={position} sx={{ color, fontSize: size }} />
      ))}
    </Stack>
  );
}
