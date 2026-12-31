import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

/** On wide screens the options stay together. */
const MAXIMUM_WIDTH_PIXELS = 640;

interface OptionToggleProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

/** Shows a few options at once, and one of them is always chosen. */
export function OptionToggle<Value extends string>({
  label,
  options,
  value,
  onChange,
}: OptionToggleProps<Value>) {
  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      color="secondary"
      aria-label={label}
      value={value}
      sx={{ maxWidth: MAXIMUM_WIDTH_PIXELS }}
      onChange={(_event, selectedValue: Value | null) => {
        // Pressing the active option again gives null.
        if (selectedValue !== null) {
          onChange(selectedValue);
        }
      }}
    >
      {options.map((option) => (
        <ToggleButton
          key={option.value}
          value={option.value}
          sx={{ textTransform: 'none', paddingX: 0.5 }}
        >
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
