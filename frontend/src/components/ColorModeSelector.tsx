import { useColorScheme } from '@mui/material/styles';

import { OptionToggle } from './OptionToggle';

const COLOR_MODES = [
  { value: 'system', label: 'Automático' },
  { value: 'light', label: 'Claro' },
  { value: 'dark', label: 'Oscuro' },
] as const;

/** The choice is kept on this device. */
export function ColorModeSelector() {
  const { mode, setMode } = useColorScheme();

  return (
    <OptionToggle
      label="Apariencia"
      options={COLOR_MODES}
      value={mode ?? 'system'}
      onChange={setMode}
    />
  );
}
