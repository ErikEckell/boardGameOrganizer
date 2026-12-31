import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import { useState } from 'react';

import { FormTextField, type FormTextFieldProps } from './FormTextField';

interface PasswordFieldProps extends Omit<FormTextFieldProps, 'type' | 'slotProps'> {
  autoComplete: 'current-password' | 'new-password';
}

/** Lets people check what they typed, so nobody has to write the password twice. */
export function PasswordField(props: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <FormTextField
      {...props}
      type={isVisible ? 'text' : 'password'}
      slotProps={{
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton
                edge="end"
                aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                onClick={() => {
                  setIsVisible(!isVisible);
                }}
              >
                {isVisible ? <VisibilityOffIcon /> : <VisibilityIcon />}
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
