import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { useState } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import type { GameDetails, GameList, GameSummary } from '../games/gameTypes';
import { SimilarGamesList } from '../games/SimilarGamesList';
import { BggResults } from './BggResults';
import type { BggSearchItem, NewBggGameForm } from './bggTypes';
import { useAddBggGame, type useBggSearch } from './useBgg';

interface BggGameAdderProps {
  searchQuery: ReturnType<typeof useBggSearch>;
  searchedName: string;
  gameList: GameList;
  shownGameIds: readonly number[];
  onAdded: (game: GameDetails) => void;
}

interface SimilarGames {
  item: BggSearchItem;
  games: readonly GameSummary[];
}

type Decision = Pick<NewBggGameForm, 'same_game_id' | 'is_different_confirmed'>;

/** Adds a game of BoardGameGeek. If it could already be in the catalog, it asks first. */
export function BggGameAdder({
  searchQuery,
  searchedName,
  gameList,
  shownGameIds,
  onAdded,
}: BggGameAdderProps) {
  const addGame = useAddBggGame();
  const [similarGames, setSimilarGames] = useState<SimilarGames | null>(null);
  const errorAlert = addGame.isError ? (
    <Alert severity="error">{getErrorMessage(addGame.error)}</Alert>
  ) : null;

  function saveGame(item: BggSearchItem, decision: Partial<Decision> = {}) {
    addGame.mutate(
      {
        bgg_id: item.bgg_id,
        searched_name: item.name,
        game_list: gameList,
        is_different_confirmed: false,
        ...decision,
      },
      {
        onSuccess: ({ game, similar_games: games }) => {
          if (game === null) {
            setSimilarGames({ item, games });
          } else {
            onAdded(game);
          }
        },
      },
    );
  }

  return (
    <Stack spacing={2}>
      {similarGames ? null : errorAlert}
      <BggResults
        searchQuery={searchQuery}
        searchedName={searchedName}
        chooseLabel="Añadir"
        shownGameIds={shownGameIds}
        isSaving={addGame.isPending}
        onChoose={(item) => {
          saveGame(item);
        }}
      />
      {similarGames ? (
        <ResponsiveDialog
          title="¿Es alguno de estos?"
          isOpen
          onClose={() => {
            setSimilarGames(null);
            addGame.reset();
          }}
        >
          <Stack spacing={2}>
            {errorAlert}
            <SimilarGamesList
              name={similarGames.item.name}
              similarGames={similarGames.games}
              isSaving={addGame.isPending}
              onSameGame={({ id }) => {
                saveGame(similarGames.item, { same_game_id: id });
              }}
              onDifferentGame={() => {
                saveGame(similarGames.item, { is_different_confirmed: true });
              }}
            />
          </Stack>
        </ResponsiveDialog>
      ) : null}
    </Stack>
  );
}
