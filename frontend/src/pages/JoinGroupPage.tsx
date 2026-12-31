import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import { Link, useLocation, useNavigate, useParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { AccessContainer } from '../components/AccessContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { AccountButtons } from '../features/auth/AccountButtons';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { formatMemberCount } from '../features/groups/formatGroup';
import { getGroupPath } from '../features/groups/groupLinks';
import type { GroupInvitePreview } from '../features/groups/groupTypes';
import { useJoinGroup } from '../features/groups/useGroupMutations';
import { useGroupInvite } from '../features/groups/useGroups';

function describeInvite(invite: GroupInvitePreview | undefined) {
  if (!invite) {
    return { title: 'Invitación' };
  }
  if (invite.group_id !== null) {
    return { title: `Ya estás en ${invite.group_name}` };
  }
  return {
    title: `Te invitaron a ${invite.group_name}`,
    description: `Ya hay ${formatMemberCount(invite.member_count)}. Al unirte, verán los juegos que tienes y los que quieres, y tú los suyos.`,
  };
}

/** Works without a session, so people know what they are invited to before creating an account. */
export function JoinGroupPage() {
  const { code = '' } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data: user } = useCurrentUser();
  const inviteQuery = useGroupInvite(code);
  const joinGroup = useJoinGroup(code);

  return (
    <AccessContainer {...describeInvite(inviteQuery.data)}>
      {joinGroup.isError ? (
        <Alert severity="error" sx={{ marginBottom: 2 }}>
          {getErrorMessage(joinGroup.error)}
        </Alert>
      ) : null}
      <QueryStateBoundary
        query={inviteQuery}
        loadingLabel="Cargando la invitación"
        errorMessage={getErrorMessage(inviteQuery.error)}
      >
        {({ group_id: groupId }) => {
          if (groupId !== null) {
            return (
              <Button
                component={Link}
                to={getGroupPath(groupId)}
                variant="contained"
                size="large"
                fullWidth
              >
                Abrir el grupo
              </Button>
            );
          }
          if (!user) {
            return <AccountButtons returnPath={pathname} />;
          }
          return (
            <Button
              variant="contained"
              size="large"
              fullWidth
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
        }}
      </QueryStateBoundary>
    </AccessContainer>
  );
}
