import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';

import { getErrorMessage } from '../api/httpClient';
import { EmptyState } from '../components/EmptyState';
import { EntityCard } from '../components/EntityCard';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import type { BggLinkedGame, BggQuestion } from '../features/bgg/bggTypes';
import { PoweredByBgg } from '../features/bgg/PoweredByBgg';
import {
  useAcceptLink,
  useBggConfirmations,
  useDismissCandidates,
  useLinkGame,
  useUndoLink,
} from '../features/bgg/useBgg';
import { getGamePath } from '../features/games/gameLinks';

function formatYear(year: number | null): string | null {
  return year === null ? null : String(year);
}

function QuestionSection({ question }: { question: BggQuestion }) {
  const linkGame = useLinkGame();
  const dismissCandidates = useDismissCandidates();
  const isSaving = linkGame.isPending || dismissCandidates.isPending;
  const error = linkGame.error ?? dismissCandidates.error;

  return (
    <PageSection title={`¿Cuál de estos es “${question.game.name}”?`}>
      {error ? <Alert severity="error">{getErrorMessage(error)}</Alert> : null}
      <ResponsiveGrid>
        {question.candidates.map((candidate) => (
          <EntityCard
            key={candidate.bgg_id}
            title={candidate.name}
            subtitle={formatYear(candidate.year_published)}
            imageUrl={candidate.thumbnail_url}
            actions={
              <Button
                color="secondary"
                disabled={isSaving}
                aria-label={['Es este:', candidate.name, candidate.year_published]
                  .filter((part) => part !== null)
                  .join(' ')}
                onClick={() => {
                  linkGame.mutate({ gameId: question.game.id, bggId: candidate.bgg_id });
                }}
              >
                Es este
              </Button>
            }
          />
        ))}
      </ResponsiveGrid>
      <Button
        variant="outlined"
        color="secondary"
        disabled={isSaving}
        sx={{ alignSelf: 'start' }}
        onClick={() => {
          dismissCandidates.mutate(question.game.id);
        }}
      >
        Ninguno es
      </Button>
    </PageSection>
  );
}

function LinkedGameCard({ linkedGame }: { linkedGame: BggLinkedGame }) {
  const { game } = linkedGame;
  const acceptLink = useAcceptLink();
  const undoLink = useUndoLink();
  const isSaving = acceptLink.isPending || undoLink.isPending;
  const error = acceptLink.error ?? undoLink.error;

  return (
    <EntityCard
      title={game.name}
      subtitle={formatYear(linkedGame.year_published)}
      details={error ? [getErrorMessage(error)] : []}
      imageUrl={linkedGame.thumbnail_url}
      to={getGamePath(game.id)}
      actions={
        <>
          <Button
            color="secondary"
            disabled={isSaving}
            aria-label={`Está bien: ${game.name}`}
            onClick={() => {
              acceptLink.mutate(game.id);
            }}
          >
            Está bien
          </Button>
          <Button
            color="secondary"
            disabled={isSaving}
            aria-label={`Es otro juego: ${game.name}`}
            onClick={() => {
              undoLink.mutate(game.id);
            }}
          >
            Es otro juego
          </Button>
        </>
      }
    />
  );
}

export function GameConfirmationsPage() {
  const confirmationsQuery = useBggConfirmations();

  return (
    <PageContainer title="Confirmar juegos">
      <QueryStateBoundary
        query={confirmationsQuery}
        loadingLabel="Cargando los juegos"
        errorMessage={getErrorMessage(confirmationsQuery.error)}
      >
        {({ questions, linked_games: linkedGames }) =>
          questions.length + linkedGames.length === 0 ? (
            <EmptyState
              title="No hay nada que confirmar"
              description="Tus juegos están al día."
              action={<TextLink to={ROUTE_PATHS.games}>Ver los juegos</TextLink>}
            />
          ) : (
            <>
              {questions.map((question) => (
                <QuestionSection key={question.game.id} question={question} />
              ))}
              {linkedGames.length > 0 ? (
                <PageSection title="Completamos estos juegos">
                  <Typography color="textSecondary">
                    Los añadiste a mano y encontramos su portada y sus datos. ¿Son los correctos?
                  </Typography>
                  <ResponsiveGrid>
                    {linkedGames.map((linkedGame) => (
                      <LinkedGameCard key={linkedGame.game.id} linkedGame={linkedGame} />
                    ))}
                  </ResponsiveGrid>
                </PageSection>
              ) : null}
              <PoweredByBgg />
            </>
          )
        }
      </QueryStateBoundary>
    </PageContainer>
  );
}
