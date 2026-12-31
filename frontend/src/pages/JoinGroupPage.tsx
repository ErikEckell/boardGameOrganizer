import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { AccountButtons } from '../features/auth/AccountButtons';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { formatMemberCount } from '../features/groups/formatGroup';
import { getGroupPath } from '../features/groups/groupLinks';
import { useJoinGroup } from '../features/groups/useGroupMutations';
import { useGroupInvite } from '../features/groups/useGroups';

/** Works without a session, so people know what they are invited to before creating an account. */
export function JoinGroupPage() {
  const { code = '' } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const inviteQuery = useGroupInvite(code);
  const joinGroup = useJoinGroup(code);

  const joinButton = (
    <Button
      variant="contained"
      loading={joinGroup.isPending}
      onClick={() => {
        joinGroup.mutate(undefined, {
          onSuccess: (group) => {
            void navigate(getGroupPath(group.id), { replace: true });
          },
        });
      }}
    >
      Unirme
    </Button>
  );
  return (
    <PageContainer title="Invitación">
      {joinGroup.isError ? (
        <Alert severity="error">{getErrorMessage(joinGroup.error)}</Alert>
      ) : null}
      <QueryStateBoundary
        query={inviteQuery}
        loadingLabel="Cargando la invitación"
        errorMessage={getErrorMessage(inviteQuery.error)}
      >
        {(invite) =>
          invite.group_id === null ? (
            <EmptyState
              title={`Te invitaron a ${invite.group_name}`}
              description={`Ya hay ${formatMemberCount(invite.member_count)}. Al unirte, verán los juegos que tienes y los que quieres, y tú los suyos.`}
              action={user ? joinButton : <AccountButtons returnPath={pathname} />}
            />
          ) : (
            <EmptyState
              title={`Ya estás en ${invite.group_name}`}
              action={
                <Button component={Link} to={getGroupPath(invite.group_id)} variant="contained">
                  Abrir el grupo
                </Button>
              }
            />
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
