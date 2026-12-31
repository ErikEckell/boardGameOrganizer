import { useLocation, useNavigate } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { Form } from '../components/Form';
import { PageContainer } from '../components/PageContainer';
import { PasswordField } from '../components/PasswordField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useResetPassword } from '../features/auth/useAuthMutations';
import { useFormFields } from '../hooks/useFormFields';

/** The email link carries its token after the #, so it is never sent to any server log. */
export function ResetPasswordPage() {
  const { hash } = useLocation();
  const navigate = useNavigate();
  const resetPassword = useResetPassword();
  const { values, getFieldProps } = useFormFields({ password: '' }, resetPassword.error);
  const token = hash.slice(1);

  return (
    <PageContainer title="Nueva contraseña">
      {token === '' ? (
        <EmptyState
          title="Este enlace está incompleto"
          description="Abre el enlace completo del correo o pide uno nuevo."
          action={<TextLink to={ROUTE_PATHS.forgotPassword}>Pedir otro enlace</TextLink>}
        />
      ) : (
        <Form
          submitLabel="Guardar contraseña"
          isSubmitting={resetPassword.isPending}
          error={resetPassword.error}
          footer={<TextLink to={ROUTE_PATHS.forgotPassword}>Pedir otro enlace</TextLink>}
          onSubmit={() => {
            resetPassword.mutate(
              { token, password: values.password },
              {
                onSuccess: () => {
                  void navigate(ROUTE_PATHS.home, { replace: true });
                },
              },
            );
          }}
        >
          <PasswordField
            {...getFieldProps('password')}
            label="Nueva contraseña"
            autoComplete="new-password"
            helperText="Al menos 8 caracteres."
          />
        </Form>
      )}
    </PageContainer>
  );
}
