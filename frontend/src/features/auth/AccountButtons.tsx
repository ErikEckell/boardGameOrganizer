import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { Link } from 'react-router';

import { ROUTE_PATHS } from '../../constants/routePaths';
import { OtherAccessButton } from './OtherAccessButton';

interface AccountButtonsProps {
  /** Where to come back after creating the account or logging in. */
  returnPath: string;
}

/** For pages that anyone can open but that need an account to continue. */
export function AccountButtons({ returnPath }: AccountButtonsProps) {
  return (
    <Stack spacing={2}>
      <Button
        component={Link}
        to={ROUTE_PATHS.register}
        state={{ returnPath }}
        variant="contained"
        size="large"
      >
        Crear cuenta
      </Button>
      <OtherAccessButton to={ROUTE_PATHS.login} state={{ returnPath }}>
        Ya tengo una cuenta
      </OtherAccessButton>
    </Stack>
  );
}
