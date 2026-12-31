import { useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { TextLink } from '../components/TextLink';
import { GameFormEditor } from '../features/games/GameFormEditor';
import { getGamePath } from '../features/games/gameLinks';
import { useEditGame } from '../features/games/useGameMutations';
import { useGame } from '../features/games/useGames';
import { useNumericParameter } from '../routes/useNumericParameter';

export function EditGamePage() {
  const navigate = useNavigate();
  const gameId = useNumericParameter('gameId');
  const gameQuery = useGame(gameId);
  const editGame = useEditGame(gameId);

  return (
    <PageContainer title="Editar juego">
      <QueryStateBoundary
        query={gameQuery}
        loadingLabel="Cargando el juego"
        errorMessage={getErrorMessage(gameQuery.error)}
      >
        {(game) =>
          game.can_edit ? (
            <GameFormEditor
              initialGame={game}
              submitLabel="Guardar cambios"
              isSubmitting={editGame.isPending}
              error={editGame.error}
              onSubmit={(form) => {
                editGame.mutate(form, {
                  onSuccess: () => {
                    void navigate(getGamePath(gameId), { replace: true });
                  },
                });
              }}
            />
          ) : (
            <EmptyState
              title="No puedes editar este juego"
              description={
                game.bgg_id === null
                  ? 'Solo puede hacerlo quien lo añadió.'
                  : 'Sus datos vienen de BoardGameGeek.'
              }
              action={<TextLink to={getGamePath(gameId)}>Volver al juego</TextLink>}
            />
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
