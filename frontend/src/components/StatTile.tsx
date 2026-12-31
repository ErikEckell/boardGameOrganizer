import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

interface StatTileProps {
  label: string;
  value: string;
  /** What the number is based on. */
  detail?: string | undefined;
}

/** One number that matters, with its name first so screen readers say what it is. */
export function StatTile({ label, value, detail }: StatTileProps) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography variant="body2" color="textSecondary">
          {label}
        </Typography>
        <Typography variant="h5" component="p">
          {value}
        </Typography>
        {detail ? (
          <Typography variant="body2" color="textSecondary">
            {detail}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}
