import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import IconButton from '@mui/material/IconButton';
import { useLocation, useNavigate } from 'react-router';

import {
  findActiveDestination,
  NAVIGATION_DESTINATIONS,
} from '../constants/navigationDestinations';
import { ROUTE_PATHS } from '../constants/routePaths';
import { FIRST_PAGE_KEY } from '../hooks/usePageArrival';

const PREVIOUS_PAGE = -1;

/** The installed app has no browser buttons. The pages of the navigation do not need it. */
export function BackButton() {
  const { pathname, key } = useLocation();
  const navigate = useNavigate();

  if (NAVIGATION_DESTINATIONS.some(({ path }) => path === pathname)) {
    return null;
  }
  return (
    <IconButton
      edge="start"
      color="inherit"
      aria-label="Volver"
      onClick={() => {
        // Opened from a link, there is no previous page in the app.
        void (key === FIRST_PAGE_KEY
          ? navigate(findActiveDestination(pathname)?.path ?? ROUTE_PATHS.home)
          : navigate(PREVIOUS_PAGE));
      }}
    >
      <ArrowBackIcon />
    </IconButton>
  );
}
