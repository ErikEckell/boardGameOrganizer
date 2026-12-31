import { useState } from 'react';

import { ApiError } from '../../api/httpClient';
import { GameFormEditor } from './GameFormEditor';
import type { GameDetails, GameForm, GameList, GameSummary } from './gameTypes';
import { SimilarGamesDialog } from './SimilarGamesDialog';
import { useAddGame, useChangeGameList, useFindNameMatches } from './useGameMutations';

const CONFLICT_STATUS = 409;

interface NewGameEditorProps {
  initialName: string;
  gameList: GameList;
  onAdded: (game: GameDetails) => void;
}

interface SimilarGames {
  form: GameForm;
  games: readonly GameSummary[];
}

/** Adds a game by hand. If the API finds similar ones, it asks before creating another. */
export function NewGameEditor({ initialName, gameList, onAdded }: NewGameEditorProps) {
  const addGame = useAddGame();
  const findNameMatches = useFindNameMatches();
  const changeGameList = useChangeGameList();
  const [similarGames, setSimilarGames] = useState<SimilarGames | null>(null);

  function saveGame(form: GameForm, isDifferentConfirmed: boolean) {
    addGame.mutate(
      { ...form, game_list: gameList, is_different_confirmed: isDifferentConfirmed },
      {
        onSuccess: onAdded,
        onError: (error) => {
          if (error instanceof ApiError && error.status === CONFLICT_STATUS) {
            findNameMatches.mutate(form.name, {
              onSuccess: ({ similar }) => {
                setSimilarGames({ form, games: similar });
              },
            });
          }
        },
      },
    );
  }

  return (
    <>
      <GameFormEditor
        initialGame={{ name: initialName }}
        submitLabel="Añadir juego"
        isSubmitting={addGame.isPending || findNameMatches.isPending || changeGameList.isPending}
        error={similarGames ? null : (findNameMatches.error ?? addGame.error)}
        onSubmit={(form) => {
          saveGame(form, false);
        }}
      />
      {similarGames ? (
        <SimilarGamesDialog
          typedName={similarGames.form.name.trim()}
          similarGames={similarGames.games}
          isAdding={addGame.isPending}
          onSameGame={(game) => {
            changeGameList.mutate(
              { gameId: game.id, gameList, isIncluded: true },
              {
                onSettled: () => {
                  onAdded(game);
                },
              },
            );
          }}
          onDifferentGame={() => {
            saveGame(similarGames.form, true);
          }}
          onClose={() => {
            setSimilarGames(null);
            addGame.reset();
          }}
        />
      ) : null}
    </>
  );
}
