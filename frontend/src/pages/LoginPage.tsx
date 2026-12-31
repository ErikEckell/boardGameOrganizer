import { useLocation } from 'react-router';

import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { PageContainer } from '../components/PageContainer';
import { PasswordField } from '../components/PasswordField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useLogin } from '../features/auth/useAuthMutations';
import { useFormFields } from '../hooks/useFormFields';
import { readLocationState } from '../routes/returnPath';

export function LoginPage() {
  const location = useLocation();
  const login = useLogin();
  const { values, getFieldProps } = useFormFields({ email: '', password: '' }, login.error);

  return (
    <PageContainer title="Entrar">
      <Form
        submitLabel="Entrar"
        isSubmitting={login.isPending}
        error={login.error}
        footer={
          <>
            <TextLink to={ROUTE_PATHS.forgotPassword}>Olvidé mi contraseña</TextLink>
            <TextLink to={ROUTE_PATHS.register} state={readLocationState(location)}>
              Crear una cuenta
            </TextLink>
          </>
        }
        onSubmit={() => {
          login.mutate(values);
        }}
      >
        <FormTextField
          {...getFieldProps('email')}
          label="Correo"
          type="email"
          autoComplete="email"
        />
        <PasswordField
          {...getFieldProps('password')}
          label="Contraseña"
          autoComplete="current-password"
        />
      </Form>
    </PageContainer>
  );
}
