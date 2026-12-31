import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CoverImage } from './CoverImage';

const CARD_IMAGE_SIZE = 80;
/** Fits in half of the smallest phone. */
const TOP_IMAGE_SIZE = 104;
/** So a long title never goes under the button of the corner. */
const CORNER_ACTION_SPACE = 5;
const SEPARATOR_SPACE = 1.75;

interface EntityCardProps {
  title: string;
  subtitle?: string | null;
  /** Short facts, one after another. */
  details?: readonly string[];
  /** Null draws a cover with the initials. Without it, the card has no cover. */
  imageUrl?: string | null;
  /** On top, the card fits in half of a phone. */
  coverPosition?: 'start' | 'top';
  /** Takes the place of the cover. */
  illustration?: ReactNode;
  /** Page that opens when the card is pressed. */
  to?: string;
  /** Icon button at the top. It works apart from the link. */
  cornerAction?: ReactNode;
  /** Buttons under the content. They work apart from the link. */
  actions?: ReactNode;
  /** More content under the details. */
  children?: ReactNode;
}

/** Card for anything that appears in a list: games, groups, matches. */
export function EntityCard({
  title,
  subtitle,
  details = [],
  imageUrl,
  coverPosition = 'start',
  illustration,
  to,
  cornerAction,
  actions,
  children,
}: EntityCardProps) {
  const isCoverOnTop = coverPosition === 'top';
  const content = (
    <CardContent
      sx={{
        display: 'flex',
        minWidth: 0,
        width: '100%',
        // The buttons of a row stay at the same height, even if a name is longer.
        ...(isCoverOnTop
          ? { flexDirection: 'column', alignItems: 'center', gap: 1, flexGrow: 1 }
          : { gap: 2 }),
      }}
    >
      {illustration}
      {imageUrl === undefined ? null : (
        <CoverImage
          name={title}
          imageUrl={imageUrl}
          size={isCoverOnTop ? TOP_IMAGE_SIZE : CARD_IMAGE_SIZE}
        />
      )}
      <Stack
        spacing={0.25}
        sx={{
          minWidth: 0,
          ...(isCoverOnTop ? { width: '100%' } : { flexGrow: 1, justifyContent: 'center' }),
        }}
      >
        <Typography
          component="h2"
          variant="h6"
          sx={{ overflowWrap: 'break-word', paddingRight: cornerAction ? CORNER_ACTION_SPACE : 0 }}
        >
          {title}
        </Typography>
        {subtitle ? (
          <Typography variant="body2" color="textSecondary">
            {subtitle}
          </Typography>
        ) : null}
        {details.length > 0 ? (
          <Box sx={{ overflow: 'hidden' }}>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', marginLeft: -SEPARATOR_SPACE }}>
              {details.map((detail) => (
                <Typography
                  key={detail}
                  variant="body2"
                  color="textSecondary"
                  sx={{
                    position: 'relative',
                    paddingLeft: SEPARATOR_SPACE,
                    // At the start of a line it is outside the box, so it is not seen.
                    '&::before': { content: '"·"', position: 'absolute', left: 5 },
                  }}
                >
                  {detail}
                </Typography>
              ))}
            </Box>
          </Box>
        ) : null}
        {children}
      </Stack>
    </CardContent>
  );

  return (
    <Card
      variant="outlined"
      sx={{ position: 'relative', height: '100%', display: 'flex', flexDirection: 'column' }}
    >
      {to === undefined ? (
        content
      ) : (
        <CardActionArea
          component={Link}
          to={to}
          sx={{ flexGrow: 1, display: 'flex', alignItems: 'start', justifyContent: 'start' }}
        >
          {content}
        </CardActionArea>
      )}
      {cornerAction ? (
        <Box sx={{ position: 'absolute', top: 4, right: 4 }}>{cornerAction}</Box>
      ) : null}
      {actions ? (
        <CardActions sx={isCoverOnTop ? { '& > *': { flexGrow: 1 } } : {}}>{actions}</CardActions>
      ) : null}
    </Card>
  );
}
