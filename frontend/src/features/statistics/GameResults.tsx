import Typography from '@mui/material/Typography';

import { formatScore } from '../../components/ScoreField';
import { formatMatchCount } from './formatStatistics';
import { usePersonalStatistics } from './useStatistics';

/** One line with how the person does at this game. Nothing until they play it. */
export function GameResults({ gameId }: { gameId: number }) {
  const { data: statistics } = usePersonalStatistics({ gameId });
  const playedGame = statistics?.most_played_games[0];

  if (!playedGame) {
    return null;
  }
  const { match_count: matchCount, win_count: winCount, best_score: bestScore } = playedGame;
  return (
    <Typography>
      {[
        `Jugaste ${formatMatchCount(matchCount)}`,
        `ganaste ${String(winCount)}`,
        ...(bestScore === null ? [] : [`mejor puntaje ${formatScore(bestScore)}`]),
      ].join(' · ')}
    </Typography>
  );
}
