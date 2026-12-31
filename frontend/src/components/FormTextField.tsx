import TextField, { type TextFieldProps } from '@mui/material/TextField';

import type { FormFieldProps } from '../hooks/useFormFields';

export type FormTextFieldProps = FormFieldProps &
  Omit<TextFieldProps, 'name' | 'value' | 'error' | 'onChange'>;

/** Text field that shows its error in place of the help text. */
export function FormTextField({
  errorMessage,
  helperText,
  onValueChange,
  ...textFieldProps
}: FormTextFieldProps) {
  return (
    <TextField
      fullWidth
      {...textFieldProps}
      error={errorMessage !== undefined}
      helperText={errorMessage ?? helperText}
      onChange={(event) => {
        onValueChange(event.target.value);
      }}
    />
  );
}
