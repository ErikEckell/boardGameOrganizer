import { FormTextField, type FormTextFieldProps } from './FormTextField';

/** Up to six digits and two decimals, with a comma or a dot. */
const SCORE_IN_PROGRESS = /^-?\d{0,6}(?:[.,]\d{0,2})?$/;

/** Ignores what cannot be part of a score, instead of showing an error later. */
export function ScoreField({ onValueChange, ...fieldProps }: Omit<FormTextFieldProps, 'type'>) {
  return (
    <FormTextField
      {...fieldProps}
      onValueChange={(text) => {
        if (SCORE_IN_PROGRESS.test(text)) {
          onValueChange(text);
        }
      }}
    />
  );
}

/** Text without any digit, such as a lone minus sign, is not a score yet. */
export function parseScore(text: string): number | null {
  return /\d/.test(text) ? Number(text.replace(',', '.')) : null;
}

export function formatScore(score: number): string {
  return score.toLocaleString('es', { useGrouping: false });
}
