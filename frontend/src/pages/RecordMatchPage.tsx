import { useNavigate, useSearchParams } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { useGame } from '../features/games/useGames';
import { MatchEditor, type PlayedGame } from '../features/matches/MatchEditor';
import {
  getMatchPath,
  MATCH_GAME_PARAMETER,
  MATCH_GROUP_PARAMETER,
} from '../features/matches/matchLinks';
import { useSaveMatch } from '../features/matches/useMatchMutations';
import { parseId } from '../routes/useNumericParameter';

function NewMatchEditor({ initialGame }: { initialGame?: PlayedGame }) {
  const [searchParameters] = useSearchParams();
  const navigate = useNavigate();
  const saveMatch = useSaveMatch(null);

  return (
    <MatchEditor
      initialGame={initialGame ?? null}
      initialGroupId={parseId(searchParameters.get(MATCH_GROUP_PARAMETER) ?? '') || null}
      isSubmitting={saveMatch.isPending}
      error={saveMatch.error}
      onSubmit={(form) => {
        saveMatch.mutate(form, {
          onSuccess: (match) => {
            void navigate(getMatchPath(match.id), { replace: true });
          },
        });
      }}
    />
  );
}

function RequestedGameEditor({ gameId }: { gameId: number }) {
  const gameQuery = useGame(gameId);
  return (
    <QueryStateBoundary
      query={gameQuery}
      loadingLabel="Cargando el juego"
      errorMessage={getErrorMessage(gameQuery.error)}
    >
      {(game) => <NewMatchEditor initialGame={game} />}
    </QueryStateBoundary>
  );
}

export function RecordMatchPage() {
  const [searchParameters] = useSearchParams();
  const requestedGame = searchParameters.get(MATCH_GAME_PARAMETER);

  return (
    <PageContainer title="Registrar partida">
      {requestedGame === null ? (
        <NewMatchEditor />
      ) : (
        <RequestedGameEditor gameId={parseId(requestedGame)} />
      )}
    </PageContainer>
  );
}
