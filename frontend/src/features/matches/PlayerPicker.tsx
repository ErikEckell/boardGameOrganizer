import PersonAddIcon from '@mui/icons-material/PersonAdd';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';

import { ChipSelector } from '../../components/ChipSelector';
import { MeepleIcon } from '../../components/MeepleIcon';
import { NameFormDialog } from '../../components/NameFormDialog';
import { getPieceColor } from '../../theme/pieceColors';
import type { AvailablePlayer } from './matchTypes';
import { useAddGuest } from './useMatchMutations';

export type PickedPlayer = Pick<AvailablePlayer, 'player_id' | 'name' | 'is_current_user'>;

interface PlayerPickerProps {
  availablePlayers: readonly PickedPlayer[];
  selectedPlayers: readonly PickedPlayer[];
  onChange: (players: PickedPlayer[]) => void;
}

export function PlayerPicker({ availablePlayers, selectedPlayers, onChange }: PlayerPickerProps) {
  const [isAddingGuest, setIsAddingGuest] = useState(false);
  const addGuest = useAddGuest();
  const selectedIds = selectedPlayers.map(({ player_id }) => player_id);
  const availableIds = availablePlayers.map(({ player_id }) => player_id);
  // Someone who already played stays visible, even if they left the group since then.
  const players = [
    ...availablePlayers,
    ...selectedPlayers.filter(({ player_id }) => !availableIds.includes(player_id)),
  ];

  function closeDialog() {
    setIsAddingGuest(false);
    addGuest.reset();
  }

  return (
    <Stack spacing={2}>
      <ChipSelector
        label="Personas"
        options={players.map(({ player_id, name, is_current_user }) => ({
          value: player_id,
          label: is_current_user ? `${name} (tú)` : name,
          icon: <MeepleIcon style={{ color: getPieceColor(name) }} />,
        }))}
        selectedValues={selectedIds}
        onToggle={(playerId) => {
          onChange(
            selectedIds.includes(playerId)
              ? selectedPlayers.filter(({ player_id }) => player_id !== playerId)
              : [...selectedPlayers, ...players.filter(({ player_id }) => player_id === playerId)],
          );
        }}
      />
      <Button
        variant="outlined"
        color="secondary"
        startIcon={<PersonAddIcon />}
        onClick={() => {
          setIsAddingGuest(true);
        }}
      >
        Añadir a alguien sin cuenta
      </Button>
      {isAddingGuest ? (
        <NameFormDialog
          title="Añadir a alguien sin cuenta"
          fieldLabel="Nombre de la persona"
          submitLabel="Añadir"
          isSubmitting={addGuest.isPending}
          error={addGuest.error}
          onSubmit={(name) => {
            addGuest.mutate(name, {
              onSuccess: (guest) => {
                // The same name gives the same person, who may be chosen already.
                if (!selectedIds.includes(guest.player_id)) {
                  onChange([...selectedPlayers, guest]);
                }
                closeDialog();
              },
            });
          }}
          onClose={closeDialog}
        />
      ) : null}
    </Stack>
  );
}
