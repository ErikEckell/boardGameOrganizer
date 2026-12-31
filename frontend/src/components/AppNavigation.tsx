import BottomNavigation from '@mui/material/BottomNavigation';
import BottomNavigationAction from '@mui/material/BottomNavigationAction';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Paper from '@mui/material/Paper';
import { useTheme } from '@mui/material/styles';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Link, useLocation } from 'react-router';

import { APP_NAME } from '../constants/brand';
import {
  findActiveDestination,
  NAVIGATION_DESTINATIONS,
} from '../constants/navigationDestinations';

const NAVIGATION_LABEL = 'Navegación principal';
const SIDEBAR_WIDTH_PIXELS = 240;

interface NavigationVariantProps {
  activePath: string | null;
}

function BottomBar({ activePath }: NavigationVariantProps) {
  return (
    <Paper
      component="nav"
      aria-label={NAVIGATION_LABEL}
      square
      elevation={3}
      sx={{
        position: 'sticky',
        bottom: 0,
        zIndex: 'appBar',
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
    >
      <BottomNavigation showLabels value={activePath}>
        {NAVIGATION_DESTINATIONS.map(({ label, shortLabel, path, Icon, isMainAction }) => (
          <BottomNavigationAction
            key={path}
            component={Link}
            to={path}
            value={path}
            label={shortLabel}
            aria-label={label}
            aria-current={path === activePath ? 'page' : undefined}
            icon={<Icon color={isMainAction ? 'secondary' : 'inherit'} />}
          />
        ))}
      </BottomNavigation>
    </Paper>
  );
}

function Sidebar({ activePath }: NavigationVariantProps) {
  return (
    <Paper
      component="nav"
      aria-label={NAVIGATION_LABEL}
      square
      elevation={0}
      sx={{
        position: 'sticky',
        top: 0,
        flexShrink: 0,
        width: SIDEBAR_WIDTH_PIXELS,
        height: '100dvh',
        overflowY: 'auto',
        borderRight: 1,
        borderColor: 'divider',
      }}
    >
      <Toolbar>
        <Typography component="p" variant="h6" color="secondary">
          {APP_NAME}
        </Typography>
      </Toolbar>
      <List>
        {NAVIGATION_DESTINATIONS.map(({ label, path, Icon, isMainAction }) => (
          <ListItem key={path} disablePadding>
            <ListItemButton
              component={Link}
              to={path}
              selected={path === activePath}
              aria-current={path === activePath ? 'page' : undefined}
            >
              <ListItemIcon>
                <Icon color={isMainAction || path === activePath ? 'secondary' : 'inherit'} />
              </ListItemIcon>
              <ListItemText primary={label} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}

/** Bottom bar within thumb reach on phones, sidebar on wide screens. */
export function AppNavigation() {
  const { pathname } = useLocation();
  const theme = useTheme();
  const isWideScreen = useMediaQuery(theme.breakpoints.up('md'));
  const activePath = findActiveDestination(pathname)?.path ?? null;

  return isWideScreen ? <Sidebar activePath={activePath} /> : <BottomBar activePath={activePath} />;
}
