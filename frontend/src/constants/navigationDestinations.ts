import AddCircleIcon from '@mui/icons-material/AddCircle';
import CasinoIcon from '@mui/icons-material/Casino';
import GroupsIcon from '@mui/icons-material/Groups';
import HomeIcon from '@mui/icons-material/Home';
import PersonIcon from '@mui/icons-material/Person';
import { matchPath } from 'react-router';

import { ROUTE_PATHS } from './routePaths';

export interface NavigationDestination {
  label: string;
  /** Fits in the narrow bottom bar. It must be part of `label` so voice control finds it. */
  shortLabel: string;
  path: string;
  Icon: typeof HomeIcon;
  isMainAction?: boolean;
}

export const NAVIGATION_DESTINATIONS: readonly NavigationDestination[] = [
  { label: 'Inicio', shortLabel: 'Inicio', path: ROUTE_PATHS.home, Icon: HomeIcon },
  { label: 'Juegos', shortLabel: 'Juegos', path: ROUTE_PATHS.games, Icon: CasinoIcon },
  {
    label: 'Registrar partida',
    shortLabel: 'Registrar',
    path: ROUTE_PATHS.recordMatch,
    Icon: AddCircleIcon,
    isMainAction: true,
  },
  { label: 'Grupos', shortLabel: 'Grupos', path: ROUTE_PATHS.groups, Icon: GroupsIcon },
  { label: 'Perfil', shortLabel: 'Perfil', path: ROUTE_PATHS.profile, Icon: PersonIcon },
];

/** A detail page such as `/games/12` keeps its section active. Home only matches exactly. */
export function findActiveDestination(pathname: string): NavigationDestination | undefined {
  return NAVIGATION_DESTINATIONS.find(({ path }) =>
    matchPath({ path, end: path === ROUTE_PATHS.home }, pathname),
  );
}
