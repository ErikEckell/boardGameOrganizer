import MuiLink from '@mui/material/Link';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

interface TextLinkProps {
  to: string;
  state?: unknown;
  children: ReactNode;
}

/** Link to another page of the app, tall enough to tap. */
export function TextLink({ to, state, children }: TextLinkProps) {
  return (
    <MuiLink
      component={Link}
      to={to}
      state={state}
      sx={{ display: 'inline-block', paddingY: 1.25, alignSelf: 'center' }}
    >
      {children}
    </MuiLink>
  );
}
