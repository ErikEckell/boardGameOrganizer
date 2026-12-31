import MuiLink from '@mui/material/Link';

const BGG_URL = 'https://boardgamegeek.com';

interface PoweredByBggProps {
  /** Opens the page of this game instead of the home page. */
  bggId?: number;
}

/** BoardGameGeek asks to be named wherever its data appears. */
export function PoweredByBgg({ bggId }: PoweredByBggProps) {
  return (
    <MuiLink
      href={bggId === undefined ? BGG_URL : `${BGG_URL}/boardgame/${String(bggId)}`}
      target="_blank"
      rel="noreferrer"
      sx={{ display: 'inline-block', paddingY: 1.25, alignSelf: 'start' }}
    >
      {bggId === undefined ? 'Powered by BGG' : 'Ver en BoardGameGeek · Powered by BGG'}
    </MuiLink>
  );
}
