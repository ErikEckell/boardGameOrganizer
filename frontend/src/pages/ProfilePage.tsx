import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../api/httpClient';
import { ColorModeSelector } from '../components/ColorModeSelector';
import { Form } from '../components/Form';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { useLogout, useUpdateProfile } from '../features/auth/useAuthMutations';
import { type CurrentUser, useCurrentUser } from '../features/auth/useCurrentUser';
import { UsernameField } from '../features/auth/UsernameField';
import { InstallAppSection } from '../features/installation/InstallAppSection';
import { useFormFields } from '../hooks/useFormFields';

const PROFILE_WIDTH_PIXELS = 480;

function UsernameForm({ user }: { user: CurrentUser }) {
  const updateProfile = useUpdateProfile();
  const { values, getFieldProps } = useFormFields({ username: user.username }, updateProfile.error);

  return (
    <Form
      submitLabel="Guardar cambios"
      isSubmitting={updateProfile.isPending}
      error={updateProfile.error}
      onSubmit={() => {
        updateProfile.mutate(values);
      }}
    >
      <UsernameField {...getFieldProps('username')} currentUsername={user.username} />
      {updateProfile.isSuccess && values.username.trim() === user.username ? (
        <Alert severity="success">Guardamos tu nombre de usuario.</Alert>
      ) : null}
    </Form>
  );
}

export function ProfilePage() {
  const { data: user } = useCurrentUser();
  const logout = useLogout();

  return (
    <PageContainer title="Tu perfil">
      {user ? (
        <Box sx={{ maxWidth: PROFILE_WIDTH_PIXELS, marginInline: 'auto' }}>
          <PageSection title="Tu cuenta">
            <Typography color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
              Entras con {user.email}. Solo tú lo ves.
            </Typography>
            <UsernameForm user={user} />
          </PageSection>
          <PageSection title="Apariencia">
            <ColorModeSelector />
          </PageSection>
          <InstallAppSection />
          {logout.isError ? <Alert severity="error">{getErrorMessage(logout.error)}</Alert> : null}
          <Button
            fullWidth
            variant="outlined"
            color="secondary"
            loading={logout.isPending}
            onClick={() => {
              logout.mutate();
            }}
          >
            Cerrar sesión
          </Button>
        </Box>
      ) : null}
    </PageContainer>
  );
}
