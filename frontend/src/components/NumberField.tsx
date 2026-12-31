import { FormTextField, type FormTextFieldProps } from './FormTextField';

const NOT_A_DIGIT = /\D/g;

interface NumberFieldProps extends Omit<FormTextFieldProps, 'type' | 'slotProps'> {
  maximumDigits: number;
}

/** Only accepts whole numbers, and opens the number keyboard on phones. */
export function NumberField({ maximumDigits, onValueChange, ...fieldProps }: NumberFieldProps) {
  return (
    <FormTextField
      {...fieldProps}
      onValueChange={(text) => {
        onValueChange(text.replace(NOT_A_DIGIT, ''));
      }}
      slotProps={{ htmlInput: { inputMode: 'numeric', maxLength: maximumDigits } }}
    />
  );
}

/** An empty field means that the value is not known. */
export function parseOptionalNumber(text: string): number | null {
  return text === '' ? null : Number(text);
}
