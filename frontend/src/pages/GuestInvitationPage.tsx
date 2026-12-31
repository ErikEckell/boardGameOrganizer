import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { useLocation, useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ROUTE_PATHS } from '../constants/routePaths';
import { AccountButtons } from '../features/auth/AccountButtons';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { useGuestInvitation } from '../features/matches/useMatches';
import { useAcceptGuestInvitation } from '../features/matches/useMatchMutations';

function describeMatches(matchCount: number): string {
  if (matchCount === 0) {
    return 'Las próximas partidas que juegues aparecerán en tu cuenta.';
  }
  return matchCount === 1
    ? 'Hay 1 partida a tu nombre. Al aceptar, pasará a tu cuenta.'
    : `Hay ${String(matchCount)} partidas a tu nombre. Al aceptar, pasarán a tu cuenta.`;
}

function GuestInvitation({ token, returnPath }: { token: string; returnPath: string }) {
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const invitationQuery = useGuestInvitation(token);
  const acceptInvitation = useAcceptGuestInvitation();

  return (
    <>
      {acceptInvitation.isError ? (
        <Alert severity="error">{getErrorMessage(acceptInvitation.error)}</Alert>
      ) : null}
      <QueryStateBoundary
        query={invitationQuery}
        loadingLabel="Cargando la invitación"
        errorMessage={getErrorMessage(invitationQuery.error)}
      >
        {({ guest_name, inviter, match_count }) => (
          <EmptyState
            title={`${inviter} jugó con ${guest_name}. ¿Eres tú?`}
            description={describeMatches(match_count)}
            action={
              user ? (
                <Button
                  variant="contained"
                  loading={acceptInvitation.isPending}
                  onClick={() => {
                    acceptInvitation.mutate(token, {
                      onSuccess: () => {
                        void navigate(ROUTE_PATHS.matches, { replace: true });
                      },
                    });
                  }}
                >
                  Sí, soy yo
                </Button>
              ) : (
                <AccountButtons returnPath={returnPath} />
              )
            }
          />
        )}
      </QueryStateBoundary>
    </>
  );
}

/** The email link carries its token after the #, so it is never sent to any server log. */
export function GuestInvitationPage() {
  const { pathname, hash } = useLocation();
  const token = hash.slice(1);

  return (
    <PageContainer title="Invitación">
      {token === '' ? (
        <EmptyState
          title="Este enlace está incompleto"
          description="Abre el enlace completo del correo o pide que te envíen otro."
        />
      ) : (
        <GuestInvitation token={token} returnPath={`${pathname}${hash}`} />
      )}
    </PageContainer>
  );
}
