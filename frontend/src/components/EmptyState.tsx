import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** Explains why a screen has nothing to show and what the person can do next. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <Stack spacing={2} sx={{ alignItems: 'center', paddingY: 6, textAlign: 'center' }}>
      <Typography component="h1" variant="h5">
        {title}
      </Typography>
      {description ? <Typography color="textSecondary">{description}</Typography> : null}
      {action}
    </Stack>
  );
}
