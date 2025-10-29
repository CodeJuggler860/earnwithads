'use client';

import {
  Button,
  Box,
  Typography,
} from '@mui/material';
import { ReactNode } from 'react';

interface ActionButtonProps {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  onClick: () => void;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  variant?: 'contained' | 'outlined' | 'text';
  fullWidth?: boolean;
  disabled?: boolean;
}

export default function ActionButton({
  title,
  subtitle,
  icon,
  onClick,
  color = 'primary',
  variant = 'contained',
  fullWidth = false,
  disabled = false,
}: ActionButtonProps) {
  return (
    <Button
      variant={variant}
      color={color}
      onClick={onClick}
      disabled={disabled}
      fullWidth={fullWidth}
      sx={{
        p: 3,
        height: 'auto',
        flexDirection: 'column',
        alignItems: 'flex-start',
        textAlign: 'left',
        background: variant === 'contained' && color === 'primary'
          ? 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)'
          : undefined,
        '&:hover': {
          background: variant === 'contained' && color === 'primary'
            ? 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)'
            : undefined,
          transform: 'translateY(-2px)',
        },
        transition: 'all 0.3s ease',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            background: variant === 'contained' 
              ? 'rgba(255, 255, 255, 0.2)' 
              : 'rgba(59, 130, 246, 0.1)',
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backdropFilter: 'blur(10px)',
          }}
        >
          {icon}
        </Box>
        <Box>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" sx={{ opacity: 0.8 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Box>
    </Button>
  );
}
