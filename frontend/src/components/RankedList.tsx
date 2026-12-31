import Box from '@mui/material/Box';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

export interface RankedItem {
  key: string | number;
  name: string;
  detail?: string;
  value: string;
  /** Its place when it can be shared. Without it, the place in the list. */
  position?: number;
  to?: string;
  /** Cover or person, before the name. */
  illustration?: ReactNode;
}

const POSITION_WIDTH = '2rem';
/** Like a podium: the first places stand out. */
const PODIUM_PLACES = 3;

function RankedItemContent({ item, position }: { item: RankedItem; position: number }) {
  return (
    <>
      <Typography
        variant="h6"
        component="span"
        color={position <= PODIUM_PLACES ? 'secondary' : 'textSecondary'}
        sx={{ width: POSITION_WIDTH, flexShrink: 0 }}
      >
        {position}
      </Typography>
      {item.illustration ? <Box sx={{ marginRight: 2 }}>{item.illustration}</Box> : null}
      <ListItemText
        primary={item.name}
        secondary={item.detail}
        slotProps={{ primary: { sx: { overflowWrap: 'anywhere' } } }}
      />
      <Typography variant="h6" component="span" sx={{ marginLeft: 2, flexShrink: 0 }}>
        {item.value}
      </Typography>
    </>
  );
}

/** Things in order, from the first to the last. */
export function RankedList({ label, items }: { label: string; items: readonly RankedItem[] }) {
  function wrapContent(item: RankedItem, content: ReactNode) {
    return item.to === undefined ? (
      <Box sx={{ display: 'flex', alignItems: 'center', paddingY: 1, width: '100%' }}>
        {content}
      </Box>
    ) : (
      <ListItemButton component={Link} to={item.to} disableGutters>
        {content}
      </ListItemButton>
    );
  }

  return (
    <List component="ol" aria-label={label} disablePadding>
      {items.map((item, index) => (
        <ListItem key={item.key} disablePadding divider>
          {wrapContent(
            item,
            <RankedItemContent item={item} position={item.position ?? index + 1} />,
          )}
        </ListItem>
      ))}
    </List>
  );
}
