import Box from '@mui/material/Box';
import FormHelperText from '@mui/material/FormHelperText';
import ToggleButton from '@mui/material/ToggleButton';

export const MAXIMUM_REVIEW_RATING = 10;
const RATINGS = Array.from({ length: MAXIMUM_REVIEW_RATING }, (_empty, index) => index + 1);
const COMFORTABLE_HEIGHT_PIXELS = 44;

interface RatingInputProps {
  label: string;
  value: number | null;
  onChange: (rating: number) => void;
  errorMessage?: string | undefined;
}

/** Ten big buttons: in two rows on phones, and in one when there is room. */
export function RatingInput({ label, value, onChange, errorMessage }: RatingInputProps) {
  return (
    <Box role="group" aria-label={label}>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(5, 1fr)', sm: 'repeat(10, 1fr)' },
          gap: 1,
        }}
      >
        {RATINGS.map((rating) => (
          <ToggleButton
            key={rating}
            value={rating}
            color="secondary"
            selected={rating === value}
            aria-label={`${String(rating)} de ${String(MAXIMUM_REVIEW_RATING)}`}
            onClick={() => {
              onChange(rating);
            }}
            sx={{ height: COMFORTABLE_HEIGHT_PIXELS }}
          >
            {rating}
          </ToggleButton>
        ))}
      </Box>
      {errorMessage === undefined ? null : <FormHelperText error>{errorMessage}</FormHelperText>}
    </Box>
  );
}
