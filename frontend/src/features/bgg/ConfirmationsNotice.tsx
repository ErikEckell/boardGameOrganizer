import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { Link } from 'react-router';

import { ROUTE_PATHS } from '../../constants/routePaths';
import { useBggConfirmations } from './useBgg';

/** Tells that some games added by hand could be completed. It takes no space without them. */
export function ConfirmationsNotice() {
  const { data } = useBggConfirmations();
  const gameCount = data ? data.questions.length + data.linked_games.length : 0;

  if (gameCount === 0) {
    return null;
  }
  return (
    <Alert
      severity="info"
      sx={{ marginBottom: 2 }}
      action={
        <Button component={Link} to={ROUTE_PATHS.gameConfirmations} color="inherit">
          Revisar
        </Button>
      }
    >
      {gameCount === 1
        ? '1 juego necesita tu confirmación.'
        : `${String(gameCount)} juegos necesitan tu confirmación.`}
    </Alert>
  );
}
