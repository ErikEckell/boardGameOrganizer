import Grid from '@mui/material/Grid';
import { Children, type ReactNode } from 'react';

/** Only spans that divide the 12 columns evenly, so rows never end with a gap. */
type ColumnSpan = 1 | 2 | 3 | 4 | 6 | 12;

export interface ColumnSpans {
  xs: ColumnSpan;
  sm?: ColumnSpan;
  md?: ColumnSpan;
  lg?: ColumnSpan;
}

/** One card per row on phones, two on tablets and three on laptops, so names fit in one line. */
const CARD_COLUMN_SPANS: ColumnSpans = { xs: 12, sm: 6, lg: 4 };

/** For cards with the cover on top, which need less width. */
export const COVER_CARD_COLUMN_SPANS: ColumnSpans = { xs: 6, sm: 4, lg: 3 };

interface ResponsiveGridProps {
  children: ReactNode;
  columnSpans?: ColumnSpans;
}

/** Places items on the 12-column grid. Every list of cards should use it. */
export function ResponsiveGrid({ children, columnSpans = CARD_COLUMN_SPANS }: ResponsiveGridProps) {
  return (
    <Grid container component="ul" spacing={2} sx={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {Children.toArray(children).map((child, index) => (
        <Grid key={index} component="li" size={columnSpans}>
          {child}
        </Grid>
      ))}
    </Grid>
  );
}
