import { useLocation } from 'react-router';

import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { PageContainer } from '../components/PageContainer';
import { PasswordField } from '../components/PasswordField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { useRegister } from '../features/auth/useAuthMutations';
import { UsernameField } from '../features/auth/UsernameField';
import { useFormFields } from '../hooks/useFormFields';
import { readLocationState } from '../routes/returnPath';

export function RegisterPage() {
  const location = useLocation();
  const register = useRegister();
  const { values, getFieldProps } = useFormFields(
    { username: '', email: '', password: '' },
    register.error,
  );

  return (
    <PageContainer title="Crear cuenta">
      <Form
        submitLabel="Crear cuenta"
        isSubmitting={register.isPending}
        error={register.error}
        footer={
          <TextLink to={ROUTE_PATHS.login} state={readLocationState(location)}>
            Ya tengo una cuenta
          </TextLink>
        }
        onSubmit={() => {
          register.mutate(values);
        }}
      >
        <UsernameField {...getFieldProps('username')} />
        <FormTextField
          {...getFieldProps('email')}
          label="Correo"
          type="email"
          autoComplete="email"
          helperText="Lo usarás para entrar y para recuperar tu contraseña."
        />
        <PasswordField
          {...getFieldProps('password')}
          label="Contraseña"
          autoComplete="new-password"
          helperText="Al menos 8 caracteres."
        />
      </Form>
    </PageContainer>
  );
}
