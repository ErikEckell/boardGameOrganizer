import Alert from '@mui/material/Alert';

import { useFormFields } from '../hooks/useFormFields';
import { Form } from './Form';
import { FormTextField } from './FormTextField';

interface EmailInvitationFormProps {
  /** The mutation that sends the email to the address it receives. */
  invitation: {
    mutate: (email: string) => void;
    variables: string | undefined;
    error: unknown;
    isPending: boolean;
    isError: boolean;
    isSuccess: boolean;
  };
}

/** Sends an invitation by email, and lets the person try again if it fails. */
export function EmailInvitationForm({ invitation }: EmailInvitationFormProps) {
  const { values, getFieldProps } = useFormFields({ email: '' }, invitation.error);

  return (
    <Form
      submitLabel={invitation.isError ? 'Reenviar' : 'Enviar por correo'}
      isSubmitting={invitation.isPending}
      error={invitation.error}
      onSubmit={() => {
        invitation.mutate(values.email);
      }}
    >
      <FormTextField {...getFieldProps('email')} label="Correo" type="email" />
      {invitation.isSuccess ? (
        <Alert severity="success">Enviamos la invitación a {invitation.variables}.</Alert>
      ) : null}
    </Form>
  );
}
