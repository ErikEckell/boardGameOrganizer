import { useColorScheme } from '@mui/material/styles';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';

const COLOR_MODES = [
  { mode: 'system', label: 'Automático' },
  { mode: 'light', label: 'Claro' },
  { mode: 'dark', label: 'Oscuro' },
] as const;

type ColorMode = (typeof COLOR_MODES)[number]['mode'];

/** The choice is kept on this device. */
export function ColorModeSelector() {
  const { mode, setMode } = useColorScheme();

  return (
    <ToggleButtonGroup
      exclusive
      fullWidth
      color="secondary"
      aria-label="Apariencia"
      value={mode ?? 'system'}
      onChange={(_event, selectedMode: ColorMode | null) => {
        // Pressing the active option again gives null, and one must always be chosen.
        if (selectedMode !== null) {
          setMode(selectedMode);
        }
      }}
    >
      {COLOR_MODES.map(({ mode: optionMode, label }) => (
        <ToggleButton key={optionMode} value={optionMode}>
          {label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
