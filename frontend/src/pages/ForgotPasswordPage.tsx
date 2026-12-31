import { AccessContainer } from '../components/AccessContainer';
import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useRequestPasswordReset } from '../features/auth/useAuthMutations';
import { useFormFields } from '../hooks/useFormFields';

export function ForgotPasswordPage() {
  const requestReset = useRequestPasswordReset();
  const { values, getFieldProps } = useFormFields({ email: '' }, requestReset.error);

  const loginLink = <TextLink to={ROUTE_PATHS.login}>Volver a iniciar sesión</TextLink>;

  if (requestReset.isSuccess) {
    return (
      <AccessContainer
        title="Revisa tu correo"
        description="Si hay una cuenta con ese correo, te enviamos un enlace que sirve durante 1 hora. Mira también en spam."
        fieldValues={Object.values(values)}
      >
        {loginLink}
      </AccessContainer>
    );
  }
  return (
    <AccessContainer
      title="Recuperar contraseña"
      description="Te enviaremos un enlace para elegir otra."
      fieldValues={Object.values(values)}
    >
      <Form
        submitLabel="Enviar enlace"
        isSubmitting={requestReset.isPending}
        error={requestReset.error}
        footer={loginLink}
        onSubmit={() => {
          requestReset.mutate(values);
        }}
      >
        <FormTextField
          {...getFieldProps('email')}
          label="Correo"
          type="email"
          autoComplete="email"
        />
      </Form>
    </AccessContainer>
  );
}
