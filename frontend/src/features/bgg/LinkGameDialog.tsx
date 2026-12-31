import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { Form } from '../../components/Form';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import { SearchField } from '../../components/SearchField';
import type { GameDetails } from '../games/gameTypes';
import { BggResults } from './BggResults';
import { useLinkGame } from './useBgg';

const ONE_COLUMN = { xs: 12 } as const;

interface LinkGameDialogProps {
  game: GameDetails;
  onLinked: (game: GameDetails) => void;
  onClose: () => void;
}

/** Completes a game added by hand with the data of BoardGameGeek. */
export function LinkGameDialog({ game, onLinked, onClose }: LinkGameDialogProps) {
  const linkGame = useLinkGame();
  const [searchText, setSearchText] = useState(game.name);
  const [searchedName, setSearchedName] = useState(game.name);

  return (
    <ResponsiveDialog title="¿Cuál es este juego?" isOpen onClose={onClose}>
      <Stack spacing={2} sx={{ paddingTop: 1 }}>
        <Typography color="textSecondary">
          Tomaremos de BoardGameGeek la portada y los datos. Tus partidas y listas no cambian.
        </Typography>
        <Form
          submitLabel="Buscar"
          isSubmitting={false}
          error={linkGame.error}
          onSubmit={() => {
            if (searchText.trim() !== '') {
              setSearchedName(searchText.trim());
            }
          }}
        >
          <SearchField label="Nombre del juego" value={searchText} onValueChange={setSearchText} />
        </Form>
        <BggResults
          searchedName={searchedName}
          chooseLabel="Es este"
          isSaving={linkGame.isPending}
          columnSpans={ONE_COLUMN}
          onChoose={({ bgg_id: bggId }) => {
            linkGame.mutate({ gameId: game.id, bggId }, { onSuccess: onLinked });
          }}
        />
      </Stack>
    </ResponsiveDialog>
  );
}
