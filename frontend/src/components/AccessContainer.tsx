import '@fontsource-variable/gabarito/index.css';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router';

import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { usePageArrival } from '../hooks/usePageArrival';
import { MeepleTrack } from './MeepleTrack';

const CONTENT_WIDTH_PIXELS = 400;
const NO_FIELDS: readonly string[] = [];

interface AccessContainerProps {
  title: string;
  description?: string;
  /** Text of each field. The player moves one space for each one that is filled. */
  fieldValues?: readonly string[];
  children: ReactNode;
}

/** Page outside the app: to get in, or to answer an invitation. It has no navigation. */
export function AccessContainer({
  title,
  description,
  fieldValues = NO_FIELDS,
  children,
}: AccessContainerProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  usePageArrival(titleRef);

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        minHeight: '100dvh',
      }}
    >
      <title>{`${title} · ${APP_NAME}`}</title>
      <Stack
        component="header"
        sx={[
          {
            flex: { md: '0 0 50%' },
            justifyContent: 'space-between',
            gap: 3,
            paddingX: { xs: 3, md: 7 },
            paddingTop: { xs: 'calc(24px + env(safe-area-inset-top))', md: 6 },
            paddingBottom: { xs: 3, md: 8 },
            backgroundColor: 'primary.main',
            color: 'primary.contrastText',
          },
          (theme) =>
            theme.applyStyles('dark', {
              backgroundColor: 'background.paper',
              color: 'text.primary',
            }),
        ]}
      >
        <Typography
          component={Link}
          to={ROUTE_PATHS.home}
          variant="h2"
          sx={{ alignSelf: 'start', color: 'inherit', textDecoration: 'none' }}
        >
          {APP_NAME}
        </Typography>
        <Stack spacing={2} sx={{ display: { xs: 'none', md: 'flex' } }}>
          <Typography component="p" variant="h1">
            ¿Quién ganó la última vez?
          </Typography>
          <Typography sx={{ maxWidth: '36ch', fontSize: '1.125rem' }}>
            Guarda tus juegos, anota cada partida y mira quién va ganando.
          </Typography>
        </Stack>
        <MeepleTrack
          stepCount={Math.max(fieldValues.length, 1)}
          completedStepCount={fieldValues.filter((value) => value.trim() !== '').length}
        />
      </Stack>
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: { md: 'center' },
          paddingX: 3,
          paddingY: { xs: 4, md: 6 },
        }}
      >
        <Box sx={{ width: '100%', maxWidth: CONTENT_WIDTH_PIXELS, marginX: 'auto' }}>
          <Stack spacing={0.5} sx={{ marginBottom: 3 }}>
            <Typography
              ref={titleRef}
              component="h1"
              variant="h3"
              tabIndex={-1}
              sx={{ outline: 0 }}
            >
              {title}
            </Typography>
            {description ? <Typography color="textSecondary">{description}</Typography> : null}
          </Stack>
          {children}
        </Box>
      </Box>
    </Box>
  );
}
