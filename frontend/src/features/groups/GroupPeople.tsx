import PersonRemoveIcon from '@mui/icons-material/PersonRemove';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { useNavigate } from 'react-router';

import { ConfirmDialog } from '../../components/ConfirmDialog';
import { MeepleRow } from '../../components/MeepleRow';
import { NameFormDialog } from '../../components/NameFormDialog';
import { ROUTE_PATHS } from '../../constants/routePaths';
import { getPieceColor } from '../../theme/pieceColors';
import type { GroupDetails, GroupMember } from './groupTypes';
import {
  useDeleteGroup,
  useLeaveGroup,
  useRemoveMember,
  useRenameGroup,
} from './useGroupMutations';

type OpenDialog = 'rename' | 'leave' | 'delete' | GroupMember | null;

interface GroupPeopleProps {
  group: GroupDetails;
  currentUserId: number;
}

export function GroupPeople({ group, currentUserId }: GroupPeopleProps) {
  const navigate = useNavigate();
  const [openDialog, setOpenDialog] = useState<OpenDialog>(null);
  const renameGroup = useRenameGroup(group.id);
  const leaveGroup = useLeaveGroup(group.id);
  const deleteGroup = useDeleteGroup(group.id);
  const removeMember = useRemoveMember(group.id);
  const isOwner = group.role === 'owner';
  const isLastMember = group.members.length === 1;

  function closeDialog() {
    setOpenDialog(null);
    [renameGroup, leaveGroup, deleteGroup, removeMember].forEach((mutation) => {
      mutation.reset();
    });
  }

  function returnToGroups() {
    void navigate(ROUTE_PATHS.groups, { replace: true });
  }

  return (
    <>
      <List sx={{ maxWidth: 'sm' }}>
        {group.members.map((member) => (
          <ListItem
            key={member.user_id}
            disableGutters
            secondaryAction={
              isOwner && member.user_id !== currentUserId ? (
                <IconButton
                  edge="end"
                  aria-label={`Quitar a ${member.username}`}
                  onClick={() => {
                    setOpenDialog(member);
                  }}
                >
                  <PersonRemoveIcon />
                </IconButton>
              ) : null
            }
          >
            <ListItemIcon sx={{ minWidth: 48 }}>
              <MeepleRow colors={[getPieceColor(member.username)]} size={36} />
            </ListItemIcon>
            <ListItemText
              primary={
                member.user_id === currentUserId ? `${member.username} (tú)` : member.username
              }
              secondary={member.role === 'owner' ? 'Administra el grupo' : null}
            />
          </ListItem>
        ))}
      </List>
      <Stack spacing={2} sx={{ marginTop: 2, maxWidth: 'sm' }}>
        {isOwner ? (
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => {
              setOpenDialog('rename');
            }}
          >
            Cambiar el nombre
          </Button>
        ) : null}
        {isLastMember ? null : (
          <Button
            variant="outlined"
            color="secondary"
            onClick={() => {
              setOpenDialog('leave');
            }}
          >
            Salir del grupo
          </Button>
        )}
        {isOwner ? (
          <Button
            variant="outlined"
            color="error"
            onClick={() => {
              setOpenDialog('delete');
            }}
          >
            Eliminar el grupo
          </Button>
        ) : null}
      </Stack>
      {openDialog === 'rename' ? (
        <NameFormDialog
          title="Cambiar el nombre"
          fieldLabel="Nombre del grupo"
          initialName={group.name}
          submitLabel="Guardar"
          isSubmitting={renameGroup.isPending}
          error={renameGroup.error}
          onSubmit={(name) => {
            renameGroup.mutate(name, { onSuccess: closeDialog });
          }}
          onClose={closeDialog}
        />
      ) : null}
      {openDialog === 'leave' ? (
        <ConfirmDialog
          title={`¿Salir de ${group.name}?`}
          description="Tus juegos dejarán de aparecer en el grupo. Para volver necesitarás otra invitación."
          confirmLabel="Salir"
          isConfirming={leaveGroup.isPending}
          error={leaveGroup.error}
          onConfirm={() => {
            leaveGroup.mutate(currentUserId, { onSuccess: returnToGroups });
          }}
          onClose={closeDialog}
        />
      ) : null}
      {openDialog === 'delete' ? (
        <ConfirmDialog
          title={`¿Eliminar ${group.name}?`}
          description="El grupo desaparecerá para todos. Cada persona conserva sus propios juegos."
          confirmLabel="Eliminar"
          isConfirming={deleteGroup.isPending}
          error={deleteGroup.error}
          onConfirm={() => {
            deleteGroup.mutate(undefined, { onSuccess: returnToGroups });
          }}
          onClose={closeDialog}
        />
      ) : null}
      {openDialog !== null && typeof openDialog === 'object' ? (
        <ConfirmDialog
          title={`¿Quitar a ${openDialog.username}?`}
          description="Sus juegos dejarán de aparecer en el grupo."
          confirmLabel="Quitar"
          isConfirming={removeMember.isPending}
          error={removeMember.error}
          onConfirm={() => {
            removeMember.mutate(openDialog.user_id, { onSuccess: closeDialog });
          }}
          onClose={closeDialog}
        />
      ) : null}
    </>
  );
}
