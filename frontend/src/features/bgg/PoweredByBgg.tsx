import Box from '@mui/material/Box';
import MuiLink from '@mui/material/Link';

import logoUrl from '../../assets/powered-by-bgg.svg';
import reversedLogoUrl from '../../assets/powered-by-bgg-reversed.svg';

const BGG_URL = 'https://boardgamegeek.com';
/** Official drawing, without changes. BoardGameGeek asks for a size at which it is easy to read. */
const LOGO_WIDTH = 162;
const LOGO_HEIGHT = 36;

interface PoweredByBggProps {
  /** Opens the page of this game instead of the home page. */
  bggId?: number;
}

/** BoardGameGeek asks for its logo, with a link, wherever its data appears. */
export function PoweredByBgg({ bggId }: PoweredByBggProps) {
  return (
    <MuiLink
      href={bggId === undefined ? BGG_URL : `${BGG_URL}/boardgame/${String(bggId)}`}
      target="_blank"
      rel="noreferrer"
      sx={{
        display: 'inline-flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        columnGap: 2,
        paddingY: 0.5,
        alignSelf: 'start',
      }}
    >
      <Box
        role="img"
        aria-label="Powered by BGG"
        // As a background, only the logo of the mode in use is downloaded.
        sx={[
          {
            width: LOGO_WIDTH,
            height: LOGO_HEIGHT,
            background: `url("${logoUrl}") left center / contain no-repeat`,
          },
          (theme) => theme.applyStyles('dark', { backgroundImage: `url("${reversedLogoUrl}")` }),
        ]}
      />
      {bggId === undefined ? null : 'Ver en BoardGameGeek'}
    </MuiLink>
  );
}
