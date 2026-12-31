import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useRef } from 'react';
import { Link } from 'react-router';

import { GamePodium } from '../components/GamePodium';
import { APP_NAME } from '../constants/brand';
import { ROUTE_PATHS } from '../constants/routePaths';
import { usePageArrival } from '../hooks/usePageArrival';

const ACTIONS_WIDTH_PIXELS = 440;
const MINIMUM_DRAWING_HEIGHT_PIXELS = 150;
/** It never takes the place of the buttons, nor grows beyond what fits its width. */
const MAXIMUM_DRAWING_HEIGHT = 'min(45dvh, 75vw)';

/** Cover of the app, for people without a session. The games stand on a table at the bottom. */
export function WelcomePage() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  usePageArrival(titleRef);

  return (
    <Box
      component="main"
      sx={[
        {
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100dvh',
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
      <title>{APP_NAME}</title>
      <Stack
        sx={{
          flex: '1 0 auto',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          paddingX: 3,
          paddingTop: 'calc(24px + env(safe-area-inset-top))',
          paddingBottom: 3,
        }}
      >
        <Typography
          ref={titleRef}
          variant="h1"
          tabIndex={-1}
          sx={{ outline: 0, fontSize: 'clamp(3.25rem, 17vw, 7rem)' }}
        >
          {APP_NAME}
        </Typography>
        <Typography component="p" variant="h5" sx={{ marginTop: 1.5 }}>
          ¿Quién ganó la última vez?
        </Typography>
        <Typography sx={{ marginTop: 1, maxWidth: { xs: '34ch', sm: 'none' } }}>
          Guarda tus juegos, anota cada partida y mira quién va ganando.
        </Typography>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          sx={{ marginTop: 3, width: '100%', maxWidth: ACTIONS_WIDTH_PIXELS }}
        >
          <Button
            component={Link}
            to={ROUTE_PATHS.register}
            variant="contained"
            color="secondary"
            size="large"
            fullWidth
          >
            Crear cuenta
          </Button>
          <Button
            component={Link}
            to={ROUTE_PATHS.login}
            variant="outlined"
            color="inherit"
            size="large"
            fullWidth
          >
            Iniciar sesión
          </Button>
        </Stack>
      </Stack>
      <Box
        sx={{
          flex: `1 0 ${String(MINIMUM_DRAWING_HEIGHT_PIXELS)}px`,
          maxHeight: MAXIMUM_DRAWING_HEIGHT,
          position: 'relative',
        }}
      >
        {/* Out of the flow, so it takes the space that is left instead of pushing the buttons. */}
        <Box sx={{ position: 'absolute', inset: 0, paddingX: 3 }}>
          <GamePodium />
        </Box>
      </Box>
      <Box
        sx={{
          height: { xs: 'calc(24px + env(safe-area-inset-bottom))', sm: '8vh' },
          backgroundColor: 'background.default',
        }}
      />
    </Box>
  );
}
