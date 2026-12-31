import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

export function LoadingIndicator({ label }: { label: string }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', paddingY: 6 }}>
      <CircularProgress color="secondary" aria-label={label} />
    </Box>
  );
}
