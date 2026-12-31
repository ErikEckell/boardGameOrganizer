import { useState } from 'react';

import { ApiError } from '../api/httpClient';

export interface FormFieldProps {
  name: string;
  value: string;
  errorMessage: string | undefined;
  onValueChange: (value: string) => void;
}

/**
 * Keeps the text of each field and shows the error the API gave for it.
 * An error disappears as soon as its field is edited.
 */
export function useFormFields<FieldName extends string>(
  initialValues: Record<FieldName, string>,
  submissionError: unknown,
) {
  const [values, setValues] = useState(initialValues);
  const [corrections, setCorrections] = useState<{ error: unknown; fields: readonly string[] }>({
    error: null,
    fields: [],
  });

  const correctedFields = corrections.error === submissionError ? corrections.fields : [];
  const fieldErrors = submissionError instanceof ApiError ? submissionError.fieldErrors : {};

  function getFieldProps(name: FieldName): FormFieldProps {
    return {
      name,
      value: values[name],
      errorMessage: correctedFields.includes(name) ? undefined : fieldErrors[name],
      onValueChange: (value) => {
        setValues((currentValues) => ({ ...currentValues, [name]: value }));
        setCorrections({ error: submissionError, fields: [...correctedFields, name] });
      },
    };
  }

  return { values, getFieldProps };
}
