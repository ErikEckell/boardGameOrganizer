import AppBar from '@mui/material/AppBar';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';

import { APP_NAME } from '../constants/brand';

interface PageContainerProps {
  title: string;
  /** Main action of the page, always reachable in the header. */
  action?: ReactNode;
  children: ReactNode;
}

/** Every page uses it, so all titles live in the same header and browser tab format. */
export function PageContainer({ title, action, children }: PageContainerProps) {
  const documentTitle = title === APP_NAME ? APP_NAME : `${title} · ${APP_NAME}`;

  return (
    <>
      <title>{documentTitle}</title>
      <AppBar position="sticky" elevation={0}>
        <Container maxWidth="lg">
          <Toolbar disableGutters sx={{ gap: 2 }}>
            <Typography component="h1" variant="h6" noWrap sx={{ flexGrow: 1 }}>
              {title}
            </Typography>
            {action}
          </Toolbar>
        </Container>
      </AppBar>
      <Container component="main" maxWidth="lg" sx={{ paddingY: 3 }}>
        {children}
      </Container>
    </>
  );
}
