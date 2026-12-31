import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import type { GameDetails, GameSummary } from './gameTypes';
import { SimilarGamesList } from './SimilarGamesList';
import { useConfirmGameName } from './useGameMutations';

interface SimilarGamesDialogProps {
  typedName: string;
  similarGames: readonly GameSummary[];
  isAdding: boolean;
  onSameGame: (game: GameDetails) => void;
  onDifferentGame: () => void;
  onClose: () => void;
}

/** Asks whether the game already exists with another spelling, and which spelling is right. */
export function SimilarGamesDialog({
  typedName,
  similarGames,
  isAdding,
  onSameGame,
  onDifferentGame,
  onClose,
}: SimilarGamesDialogProps) {
  const [chosenGame, setChosenGame] = useState<GameSummary | null>(null);
  const confirmName = useConfirmGameName();

  function confirmSpelling(game: GameSummary, isTypedNameCorrect: boolean) {
    confirmName.mutate(
      { gameId: game.id, name: typedName, is_correct_name: isTypedNameCorrect },
      { onSuccess: onSameGame },
    );
  }

  return (
    <ResponsiveDialog
      title={chosenGame ? '¿Cómo se escribe?' : '¿Es alguno de estos?'}
      isOpen
      onClose={onClose}
    >
      <Stack spacing={2}>
        {confirmName.isError ? (
          <Alert severity="error">{getErrorMessage(confirmName.error)}</Alert>
        ) : null}
        {chosenGame ? (
          <>
            <Typography color="textSecondary">
              El nombre que elijas es el que verán todos.
            </Typography>
            <Button
              variant="outlined"
              color="secondary"
              disabled={confirmName.isPending}
              onClick={() => {
                confirmSpelling(chosenGame, false);
              }}
            >
              {chosenGame.name}
            </Button>
            <Button
              variant="outlined"
              color="secondary"
              disabled={confirmName.isPending}
              onClick={() => {
                confirmSpelling(chosenGame, true);
              }}
            >
              {typedName}
            </Button>
          </>
        ) : (
          <SimilarGamesList
            name={typedName}
            similarGames={similarGames}
            isSaving={isAdding}
            onSameGame={setChosenGame}
            onDifferentGame={onDifferentGame}
          />
        )}
      </Stack>
    </ResponsiveDialog>
  );
}
