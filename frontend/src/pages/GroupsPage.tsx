import Button from '@mui/material/Button';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { EmptyState } from '../components/EmptyState';
import { EntityCard } from '../components/EntityCard';
import { MeepleRow } from '../components/MeepleRow';
import { NameFormDialog } from '../components/NameFormDialog';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { formatMemberCount } from '../features/groups/formatGroup';
import { getGroupPath } from '../features/groups/groupLinks';
import { useCreateGroup } from '../features/groups/useGroupMutations';
import { useGroups } from '../features/groups/useGroups';
import { getPieceColorAt } from '../theme/pieceColors';

export function GroupsPage() {
  const navigate = useNavigate();
  const groupsQuery = useGroups();
  const createGroup = useCreateGroup();
  const [isCreating, setIsCreating] = useState(false);

  function openForm() {
    createGroup.reset();
    setIsCreating(true);
  }

  return (
    <PageContainer
      title="Tus grupos"
      action={
        <Button color="inherit" onClick={openForm}>
          Crear
        </Button>
      }
    >
      <QueryStateBoundary
        query={groupsQuery}
        loadingLabel="Cargando tus grupos"
        errorMessage="No pudimos cargar tus grupos. Revisa tu conexión y vuelve a intentarlo."
      >
        {(groups) =>
          groups.length === 0 ? (
            <EmptyState
              title="Aún no tienes grupos"
              description="Crea uno con tu pareja o tus amigos para ver todos sus juegos juntos."
              action={
                <Button variant="contained" onClick={openForm}>
                  Crear grupo
                </Button>
              }
            />
          ) : (
            <ResponsiveGrid>
              {groups.map((group) => (
                <EntityCard
                  key={group.id}
                  title={group.name}
                  subtitle={formatMemberCount(group.member_count)}
                  to={getGroupPath(group.id)}
                >
                  <MeepleRow
                    colors={Array.from({ length: group.member_count }, (_member, position) =>
                      getPieceColorAt(group.id + position),
                    )}
                    size={32}
                  />
                </EntityCard>
              ))}
            </ResponsiveGrid>
          )
        }
      </QueryStateBoundary>
      {isCreating ? (
        <NameFormDialog
          title="Crear grupo"
          fieldLabel="Nombre del grupo"
          submitLabel="Crear grupo"
          isSubmitting={createGroup.isPending}
          error={createGroup.error}
          onSubmit={(name) => {
            createGroup.mutate(name, {
              onSuccess: (group) => {
                void navigate(getGroupPath(group.id));
              },
            });
          }}
          onClose={() => {
            setIsCreating(false);
          }}
        />
      ) : null}
    </PageContainer>
  );
}
