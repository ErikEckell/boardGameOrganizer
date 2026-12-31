import type SvgIcon from '@mui/material/SvgIcon';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export interface Fact {
  Icon: typeof SvgIcon;
  text: string;
}

/** What is known about something, one fact per line and with a drawing to find it sooner. */
export function FactList({ facts }: { facts: readonly Fact[] }) {
  return (
    <Stack component="ul" spacing={0.5} sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {facts.map(({ Icon, text }) => (
        <Stack key={text} component="li" direction="row" spacing={1}>
          <Icon fontSize="small" color="secondary" sx={{ marginTop: '2px' }} />
          <Typography sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>{text}</Typography>
        </Stack>
      ))}
    </Stack>
  );
}
