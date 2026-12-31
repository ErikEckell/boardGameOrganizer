import Card from '@mui/material/Card';
import CardActionArea from '@mui/material/CardActionArea';
import CardActions from '@mui/material/CardActions';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import { CoverImage } from './CoverImage';

const CARD_IMAGE_SIZE = 72;

interface EntityCardProps {
  title: string;
  subtitle?: string | null;
  details?: readonly string[];
  /** Null shows a drawing. Without it, the card has no place for an image. */
  imageUrl?: string | null;
  /** Page that opens when the card is pressed. */
  to?: string;
  /** Buttons under the content. They work apart from the link. */
  actions?: ReactNode;
}

/** Card for anything that appears in a list: games, groups, matches. */
export function EntityCard({
  title,
  subtitle,
  details = [],
  imageUrl,
  to,
  actions,
}: EntityCardProps) {
  const content = (
    <CardContent sx={{ display: 'flex', gap: 2, minWidth: 0 }}>
      {imageUrl === undefined ? null : <CoverImage imageUrl={imageUrl} size={CARD_IMAGE_SIZE} />}
      <Stack sx={{ minWidth: 0 }}>
        <Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        {subtitle ? <Typography color="textSecondary">{subtitle}</Typography> : null}
        {details.map((detail) => (
          <Typography key={detail} variant="body2">
            {detail}
          </Typography>
        ))}
      </Stack>
    </CardContent>
  );

  return (
    <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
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
      {actions ? <CardActions>{actions}</CardActions> : null}
    </Card>
  );
}
