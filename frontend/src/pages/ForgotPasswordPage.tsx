import { EmptyState } from '../components/EmptyState';
import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { PageContainer } from '../components/PageContainer';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useRequestPasswordReset } from '../features/auth/useAuthMutations';
import { useFormFields } from '../hooks/useFormFields';

export function ForgotPasswordPage() {
  const requestReset = useRequestPasswordReset();
  const { values, getFieldProps } = useFormFields({ email: '' }, requestReset.error);

  return (
    <PageContainer title="Recuperar contraseña">
      {requestReset.isSuccess ? (
        <EmptyState
          title="Revisa tu correo"
          description="Si hay una cuenta con ese correo, te enviamos un enlace que sirve durante 1 hora. Mira también en spam."
          action={<TextLink to={ROUTE_PATHS.login}>Volver a entrar</TextLink>}
        />
      ) : (
        <Form
          submitLabel="Enviar enlace"
          isSubmitting={requestReset.isPending}
          error={requestReset.error}
          footer={<TextLink to={ROUTE_PATHS.login}>Volver a entrar</TextLink>}
          onSubmit={() => {
            requestReset.mutate(values);
          }}
        >
          <FormTextField
            {...getFieldProps('email')}
            label="Correo"
            type="email"
            autoComplete="email"
            helperText="Te enviaremos un enlace para elegir otra contraseña."
          />
        </Form>
      )}
    </PageContainer>
  );
}
