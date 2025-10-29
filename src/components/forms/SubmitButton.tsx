'use client';

import {
  Button,
  CircularProgress,
} from '@mui/material';
import { ReactNode } from 'react';

interface SubmitButtonProps {
  children: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  size?: 'small' | 'medium' | 'large';
  variant?: 'text' | 'outlined' | 'contained';
  color?: 'primary' | 'secondary' | 'error' | 'info' | 'success' | 'warning';
  startIcon?: ReactNode;
  endIcon?: ReactNode;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
  sx?: any;
}

export default function SubmitButton({
  children,
  loading = false,
  disabled = false,
  fullWidth = true,
  size = 'large',
  variant = 'contained',
  color = 'primary',
  startIcon,
  endIcon,
  onClick,
  type = 'submit',
  sx = {},
}: SubmitButtonProps) {
  return (
    <Button
      type={type}
      variant={variant}
      size={size}
      disabled={disabled || loading}
      fullWidth={fullWidth}
      startIcon={startIcon}
      endIcon={endIcon}
      onClick={onClick}
      sx={{
        background: variant === 'contained' && color === 'primary' 
          ? 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)'
          : undefined,
        '&:hover': {
          background: variant === 'contained' && color === 'primary'
            ? 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)'
            : undefined,
        },
        py: 1.5,
        mb: 2,
        ...sx,
      }}
    >
      {loading ? (
        <CircularProgress size={24} color="inherit" />
      ) : (
        children
      )}
    </Button>
  );
}
