import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { OptionToggle } from '../components/OptionToggle';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { useCurrentUser } from '../features/auth/useCurrentUser';
import { GroupGames } from '../features/groups/GroupGames';
import { getGroupSuggestionsPath } from '../features/groups/groupLinks';
import { GroupPeople } from '../features/groups/GroupPeople';
import { InviteDialog } from '../features/groups/InviteDialog';
import { useGroup } from '../features/groups/useGroups';
import { getRecordGroupMatchPath } from '../features/matches/matchLinks';
import { MatchList } from '../features/matches/MatchList';
import { GroupResults } from '../features/statistics/GroupResults';
import { useNumericParameter } from '../routes/useNumericParameter';

const VIEW_PARAMETER = 'view';
const GROUP_VIEWS = [
  { value: 'collection', label: 'Juegos' },
  { value: 'wishlist', label: 'Deseos' },
  { value: 'matches', label: 'Partidas' },
  { value: 'people', label: 'Personas' },
] as const;

export function GroupPage() {
  const groupId = useNumericParameter('groupId');
  const groupQuery = useGroup(groupId);
  const { data: user } = useCurrentUser();
  const [searchParameters, setSearchParameters] = useSearchParams();
  const [isInviting, setIsInviting] = useState(false);
  const requestedView = searchParameters.get(VIEW_PARAMETER);
  const view = GROUP_VIEWS.find(({ value }) => value === requestedView)?.value ?? 'collection';

  return (
    <PageContainer
      title={groupQuery.data?.name ?? 'Grupo'}
      action={
        groupQuery.data ? (
          <Button
            color="inherit"
            onClick={() => {
              setIsInviting(true);
            }}
          >
            Invitar
          </Button>
        ) : null
      }
    >
      <QueryStateBoundary
        query={groupQuery}
        loadingLabel="Cargando el grupo"
        errorMessage={getErrorMessage(groupQuery.error)}
      >
        {(group) => (
          <>
            <Stack spacing={2} sx={{ marginBottom: 2 }}>
              <Button
                component={Link}
                to={getGroupSuggestionsPath(groupId)}
                variant="contained"
                startIcon={<CasinoIcon />}
                sx={{ alignSelf: { md: 'start' } }}
              >
                ¿Qué jugamos hoy?
              </Button>
              <OptionToggle
                label="Sección del grupo"
                options={GROUP_VIEWS}
                value={view}
                onChange={(selectedView) => {
                  setSearchParameters({ [VIEW_PARAMETER]: selectedView }, { replace: true });
                }}
              />
            </Stack>
            {view === 'people' && user ? (
              <GroupPeople group={group} currentUserId={user.id} />
            ) : null}
            {view === 'matches' ? <GroupResults groupId={groupId} /> : null}
            {view === 'matches' ? (
              <MatchList
                filters={{ groupId }}
                emptyState={
                  <EmptyState
                    title="Aún no hay partidas en el grupo"
                    description="Las verán todos sus miembros."
                    action={
                      <Button
                        component={Link}
                        to={getRecordGroupMatchPath(groupId)}
                        variant="contained"
                      >
                        Registrar partida
                      </Button>
                    }
                  />
                }
              />
            ) : null}
            {view === 'collection' || view === 'wishlist' ? (
              <GroupGames key={view} groupId={groupId} gameList={view} />
            ) : null}
            {isInviting ? (
              <InviteDialog
                group={group}
                onClose={() => {
                  setIsInviting(false);
                }}
              />
            ) : null}
          </>
        )}
      </QueryStateBoundary>
    </PageContainer>
  );
}
