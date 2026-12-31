import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { EmailInvitationForm } from '../../components/EmailInvitationForm';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import type { MatchPlayer } from './matchTypes';
import { useInviteGuest } from './useMatchMutations';

interface InviteGuestDialogProps {
  guest: MatchPlayer;
  onClose: () => void;
}

export function InviteGuestDialog({ guest, onClose }: InviteGuestDialogProps) {
  const invitation = useInviteGuest(guest.player_id);

  return (
    <ResponsiveDialog title={`Invitar a ${guest.name}`} isOpen onClose={onClose}>
      <Stack spacing={2}>
        <Typography color="textSecondary">
          Le llegará un enlace para crear su cuenta y conservar sus partidas.
        </Typography>
        <Alert severity="info">
          Envíalo solo a {guest.name}: quien lo abra tendrá su historial.
        </Alert>
        <EmailInvitationForm invitation={invitation} />
      </Stack>
    </ResponsiveDialog>
  );
}
