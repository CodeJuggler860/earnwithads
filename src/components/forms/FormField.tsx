'use client';

import {
  TextField,
  InputAdornment,
  IconButton,
} from '@mui/material';
import { ReactNode } from 'react';

interface FormFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: 'text' | 'email' | 'password' | 'number';
  required?: boolean;
  fullWidth?: boolean;
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  onEndIconClick?: () => void;
  multiline?: boolean;
  rows?: number;
  placeholder?: string;
  helperText?: string;
  error?: boolean;
  disabled?: boolean;
  select?: boolean;
  children?: ReactNode;
  sx?: any;
}

export default function FormField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  fullWidth = true,
  startIcon,
  endIcon,
  onEndIconClick,
  multiline = false,
  rows = 1,
  placeholder,
  helperText,
  error = false,
  disabled = false,
  select = false,
  children,
  sx = {},
}: FormFieldProps) {
  return (
    <TextField
      label={label}
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      fullWidth={fullWidth}
      multiline={multiline}
      rows={rows}
      placeholder={placeholder}
      helperText={helperText}
      error={error}
      disabled={disabled}
      select={select}
      sx={{ mb: 3, ...sx }}
      InputProps={{
        startAdornment: startIcon ? (
          <InputAdornment position="start">
            {startIcon}
          </InputAdornment>
        ) : undefined,
        endAdornment: endIcon ? (
          <InputAdornment position="end">
            {onEndIconClick ? (
              <IconButton onClick={onEndIconClick} edge="end">
                {endIcon}
              </IconButton>
            ) : (
              endIcon
            )}
          </InputAdornment>
        ) : undefined,
      }}
    >
      {children}
    </TextField>
  );
}
