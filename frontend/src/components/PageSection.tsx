import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface PageSectionProps {
  title: string;
  children: ReactNode;
}

/** A titled part of a page. The page title itself lives in the header. */
export function PageSection({ title, children }: PageSectionProps) {
  return (
    <Stack component="section" spacing={2} sx={{ marginBottom: 4 }}>
      <Typography component="h2" variant="h6">
        {title}
      </Typography>
      {children}
    </Stack>
  );
}
