import { ROUTE_PATHS } from '../constants/routePaths';

/** React Router gives the state as `any`, so it is passed on as unknown. */
export function readLocationState(location: { state: unknown }): unknown {
  return location.state;
}

/** Where to go after logging in. Home, unless a private page sent the person to log in. */
export function readReturnPath(locationState: unknown): string {
  if (
    typeof locationState === 'object' &&
    locationState !== null &&
    'returnPath' in locationState &&
    typeof locationState.returnPath === 'string'
  ) {
    return locationState.returnPath;
  }
  return ROUTE_PATHS.home;
}
