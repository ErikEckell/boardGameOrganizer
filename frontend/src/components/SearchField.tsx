import SearchIcon from '@mui/icons-material/Search';
import InputAdornment from '@mui/material/InputAdornment';
import TextField from '@mui/material/TextField';

const MAXIMUM_SEARCH_LENGTH = 100;

interface SearchFieldProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
}

export function SearchField({ label, value, onValueChange }: SearchFieldProps) {
  return (
    <TextField
      fullWidth
      type="search"
      label={label}
      value={value}
      onChange={(event) => {
        onValueChange(event.target.value);
      }}
      slotProps={{
        htmlInput: { maxLength: MAXIMUM_SEARCH_LENGTH },
        input: {
          startAdornment: (
            <InputAdornment position="start">
              <SearchIcon />
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
