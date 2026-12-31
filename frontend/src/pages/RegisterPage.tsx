import { useLocation } from 'react-router';

import { AccessContainer } from '../components/AccessContainer';
import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { PasswordField } from '../components/PasswordField';
import { ROUTE_PATHS } from '../constants/routePaths';
import { OtherAccessButton } from '../features/auth/OtherAccessButton';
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
    <AccessContainer
      title="Crear cuenta"
      description="Es gratis, y todo lo que guardes queda en tu cuenta."
      fieldValues={Object.values(values)}
    >
      <Form
        submitLabel="Crear cuenta"
        isSubmitting={register.isPending}
        error={register.error}
        footer={
          <OtherAccessButton to={ROUTE_PATHS.login} state={readLocationState(location)}>
            Ya tengo una cuenta
          </OtherAccessButton>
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
    </AccessContainer>
  );
}
