import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { CoverImage } from '../../components/CoverImage';
import { DATE_BLOCK_SIZE, DateBlock } from '../../components/DateBlock';
import { EntityCard } from '../../components/EntityCard';
import { MeepleRow } from '../../components/MeepleRow';
import { getPieceColor } from '../../theme/pieceColors';
import { formatMatchDate, formatMatchResult, formatPlayers, parseMatchDate } from './formatMatch';
import { getMatchPath } from './matchLinks';
import type { MatchSummary } from './matchTypes';

/** The matches that the person won have a pink date. */
export function MatchCard({ match }: { match: MatchSummary }) {
  const players = match.sides.flatMap((side) => side.players);
  const hasWinner = match.sides.some(({ is_winner }) => is_winner);

  return (
    <EntityCard
      title={match.game.name}
      illustration={
        <Stack spacing={1} sx={{ flexShrink: 0 }}>
          <CoverImage
            name={match.game.name}
            imageUrl={match.game.thumbnail_url}
            size={DATE_BLOCK_SIZE}
          />
          <DateBlock
            date={parseMatchDate(match.played_on)}
            label={formatMatchDate(match.played_on)}
            isHighlighted={match.is_won === true}
          />
        </Stack>
      }
      to={getMatchPath(match.id)}
    >
      <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
        {hasWinner ? <EmojiEventsIcon color="secondary" fontSize="small" /> : null}
        <Typography variant="body2" sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>
          {formatMatchResult(match)}
        </Typography>
      </Stack>
      <MeepleRow colors={players.map(({ name }) => getPieceColor(name))} size={22} />
      {players.length > 1 ? (
        <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
          Jugaron {formatPlayers(players)}
        </Typography>
      ) : null}
      {match.group ? (
        <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
          En {match.group.name}
        </Typography>
      ) : null}
    </EntityCard>
  );
}
