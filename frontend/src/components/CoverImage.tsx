import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import Box from '@mui/material/Box';
import { useState } from 'react';

interface CoverImageProps {
  /** Without an address, or if it does not load, it shows a drawing instead. */
  imageUrl: string | null;
  size: number;
}

/** Decorative: the name is always written next to it. */
export function CoverImage({ imageUrl, size }: CoverImageProps) {
  const [brokenImageUrl, setBrokenImageUrl] = useState<string | null>(null);
  const isImageVisible = imageUrl !== null && imageUrl !== brokenImageUrl;

  return (
    <Box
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
          : { backgroundColor: 'primary.main', color: 'primary.contrastText' }),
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
      ) : (
        <CasinoIcon sx={{ fontSize: size / 2 }} />
      )}
    </Box>
  );
}
