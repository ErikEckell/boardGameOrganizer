import { useLocation } from 'react-router';

import { AccessContainer } from '../components/AccessContainer';
import { Form } from '../components/Form';
import { FormTextField } from '../components/FormTextField';
import { PasswordField } from '../components/PasswordField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { OtherAccessButton } from '../features/auth/OtherAccessButton';
import { useLogin } from '../features/auth/useAuthMutations';
import { useFormFields } from '../hooks/useFormFields';
import { readLocationState } from '../routes/returnPath';

export function LoginPage() {
  const location = useLocation();
  const login = useLogin();
  const { values, getFieldProps } = useFormFields({ email: '', password: '' }, login.error);

  return (
    <AccessContainer
      title="Iniciar sesión"
      description="Tus juegos y partidas te esperan."
      fieldValues={Object.values(values)}
    >
      <Form
        submitLabel="Iniciar sesión"
        isSubmitting={login.isPending}
        error={login.error}
        footer={
          <>
            <TextLink to={ROUTE_PATHS.forgotPassword}>Olvidé mi contraseña</TextLink>
            <OtherAccessButton to={ROUTE_PATHS.register} state={readLocationState(location)}>
              Crear una cuenta
            </OtherAccessButton>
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
    </AccessContainer>
  );
}
