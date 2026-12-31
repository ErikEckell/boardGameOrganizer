import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';

import { Form } from '../../components/Form';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import type { ColumnSpans } from '../../components/ResponsiveGrid';
import { SearchField } from '../../components/SearchField';
import type { GameDetails } from '../games/gameTypes';
import { BggResults } from './BggResults';
import { useBggSearch, useLinkGame } from './useBgg';

/** The dialog is narrow on every screen. */
const DIALOG_COLUMN_SPANS: ColumnSpans = { xs: 6 };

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
  const searchQuery = useBggSearch(searchedName);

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
          searchQuery={searchQuery}
          searchedName={searchedName}
          chooseLabel="Es este"
          isSaving={linkGame.isPending}
          columnSpans={DIALOG_COLUMN_SPANS}
          onChoose={({ bgg_id: bggId }) => {
            linkGame.mutate({ gameId: game.id, bggId }, { onSuccess: onLinked });
          }}
        />
      </Stack>
    </ResponsiveDialog>
  );
}
