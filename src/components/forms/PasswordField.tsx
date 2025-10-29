'use client';

import { useState } from 'react';
import { Visibility, VisibilityOff, Lock } from '@mui/icons-material';
import FormField from './FormField';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  fullWidth?: boolean;
  sx?: any;
}

export default function PasswordField({
  label,
  value,
  onChange,
  required = false,
  fullWidth = true,
  sx = {},
}: PasswordFieldProps) {
  const [showPassword, setShowPassword] = useState(false);

  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  return (
    <FormField
      label={label}
      value={value}
      onChange={onChange}
      type={showPassword ? 'text' : 'password'}
      required={required}
      fullWidth={fullWidth}
      startIcon={<Lock color="action" />}
      endIcon={showPassword ? <VisibilityOff /> : <Visibility />}
      onEndIconClick={togglePasswordVisibility}
      sx={sx}
    />
  );
}
