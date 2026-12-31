import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import EventIcon from '@mui/icons-material/Event';
import ExtensionIcon from '@mui/icons-material/Extension';
import GroupsIcon from '@mui/icons-material/Groups';
import ScheduleIcon from '@mui/icons-material/Schedule';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';

import { getErrorMessage } from '../api/httpClient';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CoverImage } from '../components/CoverImage';
import { type Fact, FactList } from '../components/FactList';
import { MeepleRow } from '../components/MeepleRow';
import { PageContainer } from '../components/PageContainer';
import { PageSection } from '../components/PageSection';
import { QueryStateBoundary } from '../components/QueryStateBoundary';
import { ResponsiveGrid } from '../components/ResponsiveGrid';
import { formatScore } from '../components/ScoreField';
import { TextLink } from '../components/TextLink';
import { ROUTE_PATHS } from '../constants/routePaths';
import { MATCH_MODE_LABELS } from '../features/games/formatGameDetails';
import { getGamePath } from '../features/games/gameLinks';
import { formatMatchDate, formatMatchResult, formatPlayers } from '../features/matches/formatMatch';
import { InviteGuestDialog } from '../features/matches/InviteGuestDialog';
import { getEditMatchPath } from '../features/matches/matchLinks';
import type { MatchPlayer, MatchSide, MatchSummary } from '../features/matches/matchTypes';
import { useMatch } from '../features/matches/useMatches';
import { useDeleteMatch } from '../features/matches/useMatchMutations';
import { useNumericParameter } from '../routes/useNumericParameter';
import { getPieceColor } from '../theme/pieceColors';

const COVER_SIZE = 96;

/** The winners wear the color of the app, so they are seen before reading. */
function SideCard({ side, onInvite }: { side: MatchSide; onInvite: (guest: MatchPlayer) => void }) {
  const mutedColor = side.is_winner ? 'inherit' : 'textSecondary';
  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        ...(side.is_winner
          ? {
              backgroundColor: 'primary.main',
              borderColor: 'primary.main',
              color: 'primary.contrastText',
            }
          : {}),
      }}
    >
      <CardContent component={Stack} spacing={0.5}>
        <MeepleRow
          colors={side.players.map(({ name }) =>
            side.is_winner ? 'currentColor' : getPieceColor(name),
          )}
          size={36}
        />
        <Typography component="h3" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          {side.name ?? formatPlayers(side.players)}
        </Typography>
        {side.name === null ? null : (
          <Typography variant="body2" color={mutedColor} sx={{ overflowWrap: 'anywhere' }}>
            {formatPlayers(side.players)}
          </Typography>
        )}
        {side.is_winner ? (
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            <EmojiEventsIcon fontSize="small" />
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              {side.players.length > 1 ? 'Ganaron' : 'Ganó'}
            </Typography>
          </Stack>
        ) : null}
        {side.score === null ? null : (
          <Typography variant="body2" color={mutedColor}>
            Puntaje: {formatScore(side.score)}
          </Typography>
        )}
        {side.players
          .filter(({ can_invite }) => can_invite)
          .map((guest) => (
            <Button
              key={guest.player_id}
              color={side.is_winner ? 'inherit' : 'secondary'}
              variant="outlined"
              onClick={() => {
                onInvite(guest);
              }}
              sx={{ alignSelf: 'start' }}
            >
              Invitar a {guest.name}
            </Button>
          ))}
      </CardContent>
    </Card>
  );
}

function listFacts(match: MatchSummary): Fact[] {
  return [
    { Icon: EventIcon, text: formatMatchDate(match.played_on) },
    { Icon: CasinoIcon, text: MATCH_MODE_LABELS[match.mode] },
    match.duration_minutes === null
      ? null
      : { Icon: ScheduleIcon, text: `${String(match.duration_minutes)} min` },
    match.group ? { Icon: GroupsIcon, text: `En ${match.group.name}` } : null,
    match.expansions.length > 0
      ? { Icon: ExtensionIcon, text: `Con ${formatPlayers(match.expansions)}` }
      : null,
  ].filter((fact) => fact !== null);
}

function MatchDetails({ match }: { match: MatchSummary }) {
  const navigate = useNavigate();
  const deleteMatch = useDeleteMatch(match.id);
  const [invitedGuest, setInvitedGuest] = useState<MatchPlayer | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  return (
    <>
      <Stack direction="row" spacing={2} sx={{ marginBottom: 3 }}>
        <CoverImage name={match.game.name} imageUrl={match.game.thumbnail_url} size={COVER_SIZE} />
        <Box sx={{ minWidth: 0 }}>
          <FactList facts={listFacts(match)} />
          <TextLink to={getGamePath(match.game.id)}>Ver el juego</TextLink>
        </Box>
      </Stack>
      <PageSection title={formatMatchResult(match)}>
        <ResponsiveGrid>
          {match.sides.map((side) => (
            <SideCard
              key={side.players.map(({ player_id }) => player_id).join('-')}
              side={side}
              onInvite={setInvitedGuest}
            />
          ))}
        </ResponsiveGrid>
      </PageSection>
      {match.notes === null ? null : (
        <PageSection title="Notas">
          <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
            {match.notes}
          </Typography>
        </PageSection>
      )}
      {match.can_edit ? (
        <Button
          variant="outlined"
          color="error"
          onClick={() => {
            setIsDeleting(true);
          }}
        >
          Eliminar partida
        </Button>
      ) : null}
      {invitedGuest ? (
        <InviteGuestDialog
          guest={invitedGuest}
          onClose={() => {
            setInvitedGuest(null);
          }}
        />
      ) : null}
      {isDeleting ? (
        <ConfirmDialog
          title="¿Eliminar esta partida?"
          description="Desaparecerá para todas las personas que jugaron."
          confirmLabel="Eliminar"
          isConfirming={deleteMatch.isPending}
          error={deleteMatch.error}
          onConfirm={() => {
            deleteMatch.mutate(undefined, {
              onSuccess: () => {
                void navigate(ROUTE_PATHS.matches, { replace: true });
              },
            });
          }}
          onClose={() => {
            setIsDeleting(false);
            deleteMatch.reset();
          }}
        />
      ) : null}
    </>
  );
}

export function MatchPage() {
  const matchId = useNumericParameter('matchId');
  const matchQuery = useMatch(matchId);

  return (
    <PageContainer
      title={matchQuery.data?.game.name ?? 'Partida'}
      action={
        matchQuery.data?.can_edit ? (
          <Button component={Link} to={getEditMatchPath(matchId)} color="inherit">
            Editar
          </Button>
        ) : null
      }
    >
      <QueryStateBoundary
        query={matchQuery}
        loadingLabel="Cargando la partida"
        errorMessage={getErrorMessage(matchQuery.error)}
      >
        {(match) => <MatchDetails match={match} />}
      </QueryStateBoundary>
    </PageContainer>
  );
}
