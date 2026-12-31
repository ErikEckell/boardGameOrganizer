import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

export const DATE_BLOCK_SIZE = 56;
const monthFormatter = new Intl.DateTimeFormat('es', { month: 'short' });

interface DateBlockProps {
  date: Date;
  /** The whole date, for people who listen to the page. */
  label: string;
  isHighlighted?: boolean;
}

/** Like a page of a calendar. The year only appears when it is not this one. */
export function DateBlock({ date, label, isHighlighted = false }: DateBlockProps) {
  const isThisYear = date.getFullYear() === new Date().getFullYear();
  return (
    <Stack
      role="img"
      aria-label={label}
      sx={{
        flexShrink: 0,
        width: DATE_BLOCK_SIZE,
        minHeight: DATE_BLOCK_SIZE,
        alignSelf: 'start',
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: 1,
        ...(isHighlighted
          ? { backgroundColor: 'primary.main', color: 'primary.contrastText' }
          : { backgroundColor: 'action.hover', color: 'text.primary' }),
      }}
    >
      <Typography variant="h5" component="span" sx={{ lineHeight: 1 }}>
        {date.getDate()}
      </Typography>
      <Typography variant="caption" component="span" sx={{ lineHeight: 1.2 }}>
        {monthFormatter.format(date)}
      </Typography>
      {isThisYear ? null : (
        <Typography variant="caption" component="span" sx={{ lineHeight: 1.2 }}>
          {date.getFullYear()}
        </Typography>
      )}
    </Stack>
  );
}
