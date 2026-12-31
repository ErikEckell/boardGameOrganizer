import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';

interface SelectFieldProps<Value extends string> {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: Value;
  onChange: (value: Value) => void;
  helperText?: string;
}

/** For lists that are too long, or too wide for a phone, to show all the options at once. */
export function SelectField<Value extends string>({
  label,
  options,
  value,
  onChange,
  helperText,
}: SelectFieldProps<Value>) {
  return (
    <TextField
      select
      fullWidth
      label={label}
      value={value}
      helperText={helperText}
      onChange={(event) => {
        const selectedOption = options.find((option) => option.value === event.target.value);
        if (selectedOption) {
          onChange(selectedOption.value);
        }
      }}
    >
      {options.map((option) => (
        <MenuItem key={option.value} value={option.value}>
          {option.label}
        </MenuItem>
      ))}
    </TextField>
  );
}
