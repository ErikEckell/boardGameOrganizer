import CheckIcon from '@mui/icons-material/Check';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { GAME_LIST_LABELS, TARGET_LISTS, type TargetList } from './gameLists';

interface TargetListButtonsProps {
  /** Tells apart the buttons of each game for those who cannot see the card. */
  gameName: string;
  isInCollection?: boolean;
  isInWishlist?: boolean;
  isSaving: boolean;
  onChoose: (targetList: TargetList) => void;
}

/** One button for each list where the game can be saved. If it is already there, it says so. */
export function TargetListButtons({
  gameName,
  isInCollection = false,
  isInWishlist = false,
  isSaving,
  onChoose,
}: TargetListButtonsProps) {
  const isIncluded: Record<TargetList, boolean> = {
    collection: isInCollection,
    wishlist: isInWishlist,
  };
  // A game that is already owned is no longer wished.
  const visibleLists = TARGET_LISTS.filter(
    ({ value }) => value === 'collection' || !isInCollection,
  );

  return (
    <Stack spacing={1} sx={{ minWidth: 0 }}>
      {visibleLists.map(({ value, label }) =>
        isIncluded[value] ? (
          <Stack
            key={value}
            direction="row"
            spacing={0.5}
            sx={{ alignItems: 'center', justifyContent: 'center', paddingY: 1 }}
          >
            <CheckIcon color="secondary" fontSize="small" />
            <Typography variant="body2">En {GAME_LIST_LABELS[value]}</Typography>
          </Stack>
        ) : (
          <Button
            key={value}
            fullWidth
            variant="outlined"
            color="secondary"
            disabled={isSaving}
            aria-label={`${label}: ${gameName}`}
            onClick={() => {
              onChoose(value);
            }}
          >
            {label}
          </Button>
        ),
      )}
    </Stack>
  );
}
