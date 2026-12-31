import { FormTextField } from '../../components/FormTextField';
import type { FormFieldProps } from '../../hooks/useFormFields';
import { useUsernameStatus } from './useUsernameStatus';

interface UsernameFieldProps extends FormFieldProps {
  /** Keeping your own username is not a conflict. */
  currentUsername?: string;
}

export function UsernameField({
  currentUsername,
  errorMessage,
  ...fieldProps
}: UsernameFieldProps) {
  const status = useUsernameStatus(fieldProps.value, currentUsername);

  return (
    <FormTextField
      {...fieldProps}
      label="Nombre de usuario"
      autoComplete="username"
      errorMessage={errorMessage ?? status.errorMessage}
      helperText={status.helperText}
      slotProps={{ htmlInput: { autoCapitalize: 'none', spellCheck: false } }}
    />
  );
}
