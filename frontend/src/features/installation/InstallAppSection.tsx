import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { PageSection } from '../../components/PageSection';
import { askToInstall, useCanInstall } from './installPrompt';

const INSTALLED_APP_QUERY = '(display-mode: standalone)';

/** Safari cannot offer it with a button. An iPad says it is a Mac, but only an iPad has touch. */
function isAppleMobileDevice(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/** Only appears where the app can be installed and is not yet. */
export function InstallAppSection() {
  const canInstall = useCanInstall();
  const isInstalled = window.matchMedia(INSTALLED_APP_QUERY).matches;

  if (isInstalled || (!canInstall && !isAppleMobileDevice())) {
    return null;
  }
  return (
    <PageSection title="Instalar la app">
      {canInstall ? (
        <Button
          variant="outlined"
          color="secondary"
          onClick={() => {
            void askToInstall();
          }}
        >
          Añadir a la pantalla de inicio
        </Button>
      ) : (
        <Typography color="textSecondary">
          En Safari, pulsa Compartir y luego “Añadir a pantalla de inicio”.
        </Typography>
      )}
    </PageSection>
  );
}
