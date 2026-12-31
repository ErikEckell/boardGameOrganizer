import Box from '@mui/material/Box';
import { useState } from 'react';

import { getPieceColor, TEXT_ON_PIECE_COLOR } from '../theme/pieceColors';
import { getInitials } from '../utils/getInitials';

const LID_BORDER_PIXELS = 2;

interface CoverImageProps {
  name: string;
  /** Without an address, or if it does not load, it draws a box lid with the initials. */
  imageUrl: string | null;
  size: number;
}

/** Decorative: the name is always written next to it. */
export function CoverImage({ name, imageUrl, size }: CoverImageProps) {
  const [brokenImageUrl, setBrokenImageUrl] = useState<string | null>(null);
  const isImageVisible = imageUrl !== null && imageUrl !== brokenImageUrl;

  return (
    <Box
      aria-hidden
      data-initials={isImageVisible ? undefined : getInitials(name)}
      sx={{
        width: size,
        height: size,
        flexShrink: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        borderRadius: 1,
        ...(isImageVisible
          ? {}
          : {
              backgroundColor: getPieceColor(name),
              color: TEXT_ON_PIECE_COLOR,
              outline: `${String(LID_BORDER_PIXELS)}px solid`,
              outlineColor: 'color-mix(in srgb, currentColor 45%, transparent)',
              outlineOffset: `-${String(size / 12)}px`,
              // Drawn, not written, so nobody reads or copies them as part of the name.
              '&::before': {
                content: 'attr(data-initials)',
                typography: 'h4',
                fontSize: size * 0.4,
                lineHeight: 1,
              },
            }),
      }}
    >
      {isImageVisible ? (
        <Box
          component="img"
          src={imageUrl}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          onError={() => {
            setBrokenImageUrl(imageUrl);
          }}
          sx={{ objectFit: 'contain' }}
        />
      ) : null}
    </Box>
  );
}
