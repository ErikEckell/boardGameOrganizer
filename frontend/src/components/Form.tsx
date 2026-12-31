import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import type { ReactNode } from 'react';

import { ApiError, getErrorMessage } from '../api/httpClient';

const FORM_WIDTH_PIXELS = 480;

interface FormProps {
  submitLabel: string;
  isSubmitting: boolean;
  error: unknown;
  onSubmit: () => void;
  children: ReactNode;
  /** Links to other options, after the main action. */
  footer?: ReactNode;
}

function hasFieldErrors(error: unknown): boolean {
  return error instanceof ApiError && Object.keys(error.fieldErrors).length > 0;
}

/** Same width, spacing, error message and submit button for every form. */
export function Form({ submitLabel, isSubmitting, error, onSubmit, children, footer }: FormProps) {
  return (
    <Stack
      component="form"
      noValidate
      spacing={2}
      sx={{ maxWidth: FORM_WIDTH_PIXELS, marginInline: 'auto' }}
      onSubmit={(event) => {
        event.preventDefault();
        // A dialog opened from another form would also send that one.
        event.stopPropagation();
        if (!isSubmitting) {
          onSubmit();
        }
      }}
    >
      {error && !hasFieldErrors(error) ? (
        <Alert severity="error">{getErrorMessage(error)}</Alert>
      ) : null}
      {children}
      <Button type="submit" variant="contained" size="large" loading={isSubmitting}>
        {submitLabel}
      </Button>
      {footer}
    </Stack>
  );
}
