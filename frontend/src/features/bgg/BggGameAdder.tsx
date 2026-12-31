import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import { useState } from 'react';

import { getErrorMessage } from '../../api/httpClient';
import { ResponsiveDialog } from '../../components/ResponsiveDialog';
import type { TargetList } from '../games/gameLists';
import type { GameDetails, GameSummary } from '../games/gameTypes';
import { SimilarGamesList } from '../games/SimilarGamesList';
import { TargetListButtons } from '../games/TargetListButtons';
import { BggResults, getFullName } from './BggResults';
import type { BggSearchItem, NewBggGameForm } from './bggTypes';
import { useAddBggGame, type BggSearch } from './useBgg';

interface BggGameAdderProps {
  search: BggSearch;
  searchedName: string;
  shownGameIds: readonly number[];
  onAdded: (game: GameDetails) => void;
}

interface SimilarGames {
  item: BggSearchItem;
  targetList: TargetList;
  games: readonly GameSummary[];
}

type Decision = Pick<NewBggGameForm, 'same_game_id' | 'is_different_confirmed'>;

/** Adds a game of BoardGameGeek. If it could already be in the catalog, it asks first. */
export function BggGameAdder({ search, searchedName, shownGameIds, onAdded }: BggGameAdderProps) {
  const addGame = useAddBggGame();
  const [similarGames, setSimilarGames] = useState<SimilarGames | null>(null);
  const errorAlert = addGame.isError ? (
    <Alert severity="error">{getErrorMessage(addGame.error)}</Alert>
  ) : null;

  function saveGame(item: BggSearchItem, targetList: TargetList, decision: Partial<Decision> = {}) {
    addGame.mutate(
      {
        bgg_id: item.bgg_id,
        searched_name: item.name,
        game_list: targetList,
        is_different_confirmed: false,
        ...decision,
      },
      {
        onSuccess: ({ game, similar_games: games }) => {
          if (game === null) {
            setSimilarGames({ item, targetList, games });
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
        search={search}
        searchedName={searchedName}
        shownGameIds={shownGameIds}
        renderActions={(item) => (
          <TargetListButtons
            gameName={getFullName(item)}
            isSaving={addGame.isPending}
            onChoose={(targetList) => {
              saveGame(item, targetList);
            }}
          />
        )}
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
                saveGame(similarGames.item, similarGames.targetList, { same_game_id: id });
              }}
              onDifferentGame={() => {
                saveGame(similarGames.item, similarGames.targetList, {
                  is_different_confirmed: true,
                });
              }}
            />
          </Stack>
        </ResponsiveDialog>
      ) : null}
    </Stack>
  );
}
