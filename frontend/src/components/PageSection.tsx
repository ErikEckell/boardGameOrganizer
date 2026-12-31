import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

interface PageSectionProps {
  title: string;
  /** Link or button next to the title. */
  action?: ReactNode;
  children: ReactNode;
}

/** A titled part of a page. The page title itself lives in the header. */
export function PageSection({ title, action, children }: PageSectionProps) {
  return (
    <Stack component="section" spacing={2} sx={{ marginBottom: 4 }}>
      <Stack
        direction="row"
        spacing={2}
        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere', minWidth: 0 }}>
          {title}
        </Typography>
        {action}
      </Stack>
      {children}
    </Stack>
  );
}
