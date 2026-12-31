import { useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { PageContainer } from '../components/PageContainer';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { MatchEditor } from '../features/matches/MatchEditor';
import { getMatchPath } from '../features/matches/matchLinks';
import { useMatch } from '../features/matches/useMatches';
import { useSaveMatch } from '../features/matches/useMatchMutations';
import { useNumericParameter } from '../routes/useNumericParameter';

export function EditMatchPage() {
  const matchId = useNumericParameter('matchId');
  const navigate = useNavigate();
  const matchQuery = useMatch(matchId);
  const saveMatch = useSaveMatch(matchId);

  return (
    <PageContainer title="Editar partida">
      <QueryStateBoundary
        query={matchQuery}
        loadingLabel="Cargando la partida"
        errorMessage={getErrorMessage(matchQuery.error)}
      >
        {(match) =>
          match.can_edit ? (
            <MatchEditor
              savedMatch={match}
              isSubmitting={saveMatch.isPending}
              error={saveMatch.error}
              onSubmit={(form) => {
                saveMatch.mutate(form, {
                  onSuccess: () => {
                    void navigate(getMatchPath(matchId), { replace: true });
                  },
                });
              }}
            />
          ) : (
            <EmptyState title="Solo quien registró esta partida puede cambiarla" />
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
