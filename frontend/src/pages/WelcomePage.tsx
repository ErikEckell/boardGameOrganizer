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

const CONTENT_WIDTH_PIXELS = 1400;
const ACTIONS_WIDTH_PIXELS = 400;
const MINIMUM_DRAWING_HEIGHT_PIXELS = 170;
const MAXIMUM_DRAWING_HEIGHT_PIXELS = 620;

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
      <Box
        sx={{
          flexGrow: 1,
          display: 'grid',
          width: '100%',
          maxWidth: { md: CONTENT_WIDTH_PIXELS },
          marginX: 'auto',
          gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
          gridTemplateRows: { xs: 'auto 1fr auto', md: '1fr auto auto 1fr' },
          columnGap: 6,
          paddingX: { md: 6 },
        }}
      >
        <Stack
          spacing={1.5}
          sx={{
            gridRow: { md: 2 },
            paddingX: { xs: 3, md: 0 },
            paddingTop: { xs: 'calc(40px + env(safe-area-inset-top))', md: 6 },
            textAlign: { xs: 'center', md: 'start' },
            alignItems: { xs: 'center', md: 'start' },
          }}
        >
          <Typography
            ref={titleRef}
            variant="h1"
            tabIndex={-1}
            sx={{
              outline: 0,
              fontSize: { xs: 'clamp(3.25rem, 17vw, 6rem)', md: 'clamp(4.5rem, 8vw, 7.5rem)' },
            }}
          >
            {APP_NAME}
          </Typography>
          <Typography component="p" variant="h5">
            ¿Quién ganó la última vez?
          </Typography>
          <Typography sx={{ maxWidth: '34ch', fontSize: { md: '1.125rem' } }}>
            Guarda tus juegos, anota cada partida y mira quién va ganando.
          </Typography>
        </Stack>
        <Box
          sx={{
            gridColumn: { md: 2 },
            gridRow: { md: '1 / -1' },
            alignSelf: { md: 'end' },
            position: 'relative',
            height: { md: '100%' },
            minHeight: MINIMUM_DRAWING_HEIGHT_PIXELS,
            maxHeight: { md: MAXIMUM_DRAWING_HEIGHT_PIXELS },
            marginTop: { xs: 2, md: 6 },
          }}
        >
          {/* Out of the flow, so it takes the space that is left instead of pushing the buttons. */}
          <Box sx={{ position: 'absolute', inset: 0, paddingX: { xs: 3, md: 0 } }}>
            <GamePodium />
          </Box>
        </Box>
        <Box
          sx={{
            gridColumn: { md: 1 },
            gridRow: { md: 3 },
            backgroundColor: { xs: 'background.default', md: 'transparent' },
            paddingX: { xs: 3, md: 0 },
            paddingTop: { xs: 3, md: 4 },
            paddingBottom: { xs: 'calc(24px + env(safe-area-inset-bottom))', md: 6 },
          }}
        >
          <Stack
            spacing={1.5}
            sx={{ maxWidth: ACTIONS_WIDTH_PIXELS, marginX: { xs: 'auto', md: 0 } }}
          >
            <Button
              component={Link}
              to={ROUTE_PATHS.register}
              variant="contained"
              color="secondary"
              size="large"
            >
              Crear cuenta
            </Button>
            <Button
              component={Link}
              to={ROUTE_PATHS.login}
              variant="outlined"
              color="inherit"
              size="large"
            >
              Iniciar sesión
            </Button>
          </Stack>
        </Box>
      </Box>
      <Box
        sx={{
          display: { xs: 'none', md: 'block' },
          height: '12vh',
          backgroundColor: 'background.default',
        }}
      />
    </Box>
  );
}
