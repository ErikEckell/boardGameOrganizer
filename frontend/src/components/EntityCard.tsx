import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Typography from '@mui/material/Typography';

interface EntityCardProps {
  title: string;
  subtitle?: string | null;
  details?: readonly string[];
}

/** Card for anything that appears in a list: games, groups, matches. */
export function EntityCard({ title, subtitle, details = [] }: EntityCardProps) {
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent>
        <Typography component="h2" variant="h6" sx={{ overflowWrap: 'anywhere' }}>
          {title}
        </Typography>
        {subtitle ? <Typography color="textSecondary">{subtitle}</Typography> : null}
        {details.map((detail) => (
          <Typography key={detail} variant="body2">
            {detail}
          </Typography>
        ))}
      </CardContent>
    </Card>
  );
}
