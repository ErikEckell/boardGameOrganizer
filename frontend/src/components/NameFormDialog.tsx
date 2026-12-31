import { useFormFields } from '../hooks/useFormFields';
import { Form } from './Form';
import { FormTextField } from './FormTextField';
import { ResponsiveDialog } from './ResponsiveDialog';

interface NameFormDialogProps {
  title: string;
  fieldLabel: string;
  initialName?: string;
  submitLabel: string;
  isSubmitting: boolean;
  error: unknown;
  onSubmit: (name: string) => void;
  onClose: () => void;
}

/** Asks for one name, to create something or to rename it. */
export function NameFormDialog({
  title,
  fieldLabel,
  initialName = '',
  submitLabel,
  isSubmitting,
  error,
  onSubmit,
  onClose,
}: NameFormDialogProps) {
  const { values, getFieldProps } = useFormFields({ name: initialName }, error);

  return (
    <ResponsiveDialog title={title} isOpen onClose={onClose}>
      <Form
        submitLabel={submitLabel}
        isSubmitting={isSubmitting}
        error={error}
        onSubmit={() => {
          onSubmit(values.name);
        }}
      >
        {/* Room for the floating label, which the dialog would cut. */}
        <FormTextField {...getFieldProps('name')} label={fieldLabel} sx={{ marginTop: 1 }} />
      </Form>
    </ResponsiveDialog>
  );
}
