import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { Form } from '../../components/Form';
import { FormTextField } from '../../components/FormTextField';
import { QueryStateBoundary } from '../../components/QueryStateBoundary';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import { useFormFields } from '../../hooks/useFormFields';
import { getJoinGroupUrl } from './groupLinks';
import type { GroupDetails } from './groupTypes';
import {
  getInviteLinkQueryKey,
  requestInviteLink,
  useCancelInviteLink,
  useSendGroupInvitation,
} from './useGroupMutations';

type ShareResult = 'copied' | 'failed' | null;

function ShareLink({ group, inviteUrl }: { group: GroupDetails; inviteUrl: string }) {
  const [shareResult, setShareResult] = useState<ShareResult>(null);
  const canShare = 'share' in navigator;

  async function shareLink() {
    try {
      if (canShare) {
        await navigator.share({ title: `Únete a ${group.name}`, url: inviteUrl });
        return;
      }
      await navigator.clipboard.writeText(inviteUrl);
      setShareResult('copied');
    } catch (error) {
      // Closing the share menu is not a problem.
      const wasCancelled = error instanceof DOMException && error.name === 'AbortError';
      setShareResult(wasCancelled ? null : 'failed');
    }
  }

  return (
    <>
      <TextField
        fullWidth
        label="Enlace de invitación"
        value={inviteUrl}
        helperText="Quien lo abra podrá unirse. Sirve durante 7 días."
        slotProps={{ input: { readOnly: true } }}
      />
      <Button
        variant="contained"
        onClick={() => {
          void shareLink();
        }}
      >
        {canShare ? 'Compartir enlace' : 'Copiar enlace'}
      </Button>
      {shareResult === 'copied' ? <Alert severity="success">Enlace copiado.</Alert> : null}
      {shareResult === 'failed' ? (
        <Alert severity="info">Selecciona el enlace y cópialo a mano.</Alert>
      ) : null}
    </>
  );
}

function EmailInvitation({ groupId }: { groupId: number }) {
  const sendInvitation = useSendGroupInvitation(groupId);
  const { values, getFieldProps } = useFormFields({ email: '' }, sendInvitation.error);

  return (
    <Form
      submitLabel={sendInvitation.isError ? 'Reenviar' : 'Enviar por correo'}
      isSubmitting={sendInvitation.isPending}
      error={sendInvitation.error}
      onSubmit={() => {
        sendInvitation.mutate(values.email);
      }}
    >
      <FormTextField {...getFieldProps('email')} label="Correo" type="email" />
      {sendInvitation.isSuccess ? (
        <Alert severity="success">Enviamos la invitación a {sendInvitation.variables}.</Alert>
      ) : null}
    </Form>
  );
}

interface InviteDialogProps {
  group: GroupDetails;
  onClose: () => void;
}

export function InviteDialog({ group, onClose }: InviteDialogProps) {
  const inviteQuery = useQuery({
    queryKey: getInviteLinkQueryKey(group.id),
    queryFn: () => requestInviteLink(group.id),
  });
  const cancelLink = useCancelInviteLink(group.id);

  return (
    <ResponsiveDialog title="Invitar al grupo" isOpen onClose={onClose}>
      <Stack spacing={2} sx={{ paddingTop: 1 }}>
        <QueryStateBoundary
          query={inviteQuery}
          loadingLabel="Preparando el enlace"
          errorMessage="No pudimos preparar el enlace. Vuelve a intentarlo."
        >
          {({ code }) => <ShareLink key={code} group={group} inviteUrl={getJoinGroupUrl(code)} />}
        </QueryStateBoundary>
        <Typography component="h3" variant="subtitle1">
          O envíalo por correo
        </Typography>
        <EmailInvitation groupId={group.id} />
        {group.role === 'owner' ? (
          <Button
            color="secondary"
            loading={cancelLink.isPending}
            onClick={() => {
              cancelLink.mutate();
            }}
          >
            Anular este enlace y crear otro
          </Button>
        ) : null}
      </Stack>
    </ResponsiveDialog>
  );
}
