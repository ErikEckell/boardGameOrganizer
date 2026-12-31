import Button from '@mui/material/Button';
import { Link } from 'react-router';

interface OtherAccessButtonProps {
  to: string;
  /** Remembers where the person was going. */
  state: unknown;
  children: string;
}

/** Goes from logging in to creating an account, and back. */
export function OtherAccessButton({ to, state, children }: OtherAccessButtonProps) {
  return (
    <Button
      component={Link}
      to={to}
      state={state}
      variant="outlined"
      color="secondary"
      size="large"
    >
      {children}
    </Button>
  );
}
