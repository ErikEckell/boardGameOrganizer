import CheckIcon from '@mui/icons-material/Check';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import type { ReactElement } from 'react';

const COMFORTABLE_HEIGHT_PIXELS = 44;

interface ChipSelectorProps {
  label: string;
  options: readonly { value: number; label: string; icon?: ReactElement }[];
  selectedValues: readonly number[];
  onToggle: (value: number) => void;
}

/** Choose any number of options by tapping them. */
export function ChipSelector({ label, options, selectedValues, onToggle }: ChipSelectorProps) {
  return (
    <Stack
      direction="row"
      useFlexGap
      role="group"
      aria-label={label}
      sx={{ flexWrap: 'wrap' }}
      spacing={1}
    >
      {options.map((option) => {
        const isSelected = selectedValues.includes(option.value);
        const icon = isSelected ? <CheckIcon /> : option.icon;
        return (
          <Chip
            key={option.value}
            component="button"
            type="button"
            label={option.label}
            aria-pressed={isSelected}
            color={isSelected ? 'primary' : 'default'}
            variant={isSelected ? 'filled' : 'outlined'}
            {...(icon ? { icon } : {})}
            onClick={() => {
              onToggle(option.value);
            }}
            sx={{ height: COMFORTABLE_HEIGHT_PIXELS, maxWidth: '100%' }}
          />
        );
      })}
    </Stack>
  );
}
