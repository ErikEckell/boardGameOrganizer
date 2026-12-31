import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import type { GameDetails } from '../games/gameTypes';
import { LinkGameDialog } from './LinkGameDialog';
import { useIsBggAvailable, useUndoLink } from './useBgg';

interface BggLinkButtonsProps {
  game: GameDetails;
  /** The linked game can be another one, if it was already in the catalog. */
  onLinked: (game: GameDetails) => void;
}

/** Whoever added a game by hand can complete it with BoardGameGeek, and go back. */
export function BggLinkButtons({ game, onLinked }: BggLinkButtonsProps) {
  const isBggAvailable = useIsBggAvailable();
  const undoLink = useUndoLink();
  const [isChoosing, setIsChoosing] = useState(false);

  if (game.can_undo_link) {
    return (
      <Stack spacing={1} sx={{ alignItems: 'start' }}>
        {undoLink.isError ? (
          <Alert severity="error">{getErrorMessage(undoLink.error)}</Alert>
        ) : null}
        <Button
          color="secondary"
          loading={undoLink.isPending}
          onClick={() => {
            undoLink.mutate(game.id);
          }}
        >
          Estos datos son de otro juego
        </Button>
      </Stack>
    );
  }
  if (!game.can_link || !isBggAvailable) {
    return null;
  }
  return (
    <>
      <Button
        variant="outlined"
        color="secondary"
        sx={{ alignSelf: 'start' }}
        onClick={() => {
          setIsChoosing(true);
        }}
      >
        Buscar en BoardGameGeek
      </Button>
      {isChoosing ? (
        <LinkGameDialog
          game={game}
          onLinked={(linkedGame) => {
            setIsChoosing(false);
            onLinked(linkedGame);
          }}
          onClose={() => {
            setIsChoosing(false);
          }}
        />
      ) : null}
    </>
  );
}
