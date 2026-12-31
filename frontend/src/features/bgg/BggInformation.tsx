import Typography from '@mui/material/Typography';

import { ExpandableText } from '../../components/ExpandableText';
import { PageSection } from '../../components/PageSection';
import type { GameDetails } from '../games/gameTypes';
import { PoweredByBgg } from './PoweredByBgg';

const DESCRIPTION_LANGUAGE = 'en';

/** The texts are shown as BoardGameGeek wrote them. */
export function BggInformation({ game }: { game: GameDetails }) {
  if (game.bgg_id === null) {
    return null;
  }
  return (
    <PageSection title="Sobre el juego">
      {game.mechanics.length > 0 ? (
        <Typography color="textSecondary">{game.mechanics.join(' · ')}</Typography>
      ) : null}
      {game.description ? (
        <ExpandableText language={DESCRIPTION_LANGUAGE}>{game.description}</ExpandableText>
      ) : null}
      <PoweredByBgg bggId={game.bgg_id} />
    </PageSection>
  );
}
