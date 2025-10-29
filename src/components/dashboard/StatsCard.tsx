'use client';

import {
  Card,
  CardContent,
  Typography,
  Box,
} from '@mui/material';
import { ReactNode } from 'react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: ReactNode;
  color?: 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info';
  gradient?: string;
}

export default function StatsCard({
  title,
  value,
  subtitle,
  icon,
  color = 'primary',
  gradient,
}: StatsCardProps) {
  const getGradient = () => {
    if (gradient) return gradient;
    
    switch (color) {
      case 'primary':
        return 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
      case 'secondary':
        return 'linear-gradient(135deg, #2d1b69 0%, #11998e 100%)';
      case 'success':
        return 'linear-gradient(135deg, #0f4c3a 0%, #1a5f3f 100%)';
      case 'error':
        return 'linear-gradient(135deg, #4a0e0e 0%, #6b1a1a 100%)';
      case 'warning':
        return 'linear-gradient(135deg, #3d2914 0%, #5d3a1a 100%)';
      case 'info':
        return 'linear-gradient(135deg, #0c2d4a 0%, #1e3a5f 100%)';
      default:
        return 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
    }
  };

  return (
    <Card
      sx={{
        background: getGradient(),
        color: 'white',
        cursor: 'pointer',
        transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        borderRadius: 3,
        overflow: 'hidden',
        position: 'relative',
        '&:hover': {
          transform: 'translateY(-12px) scale(1.02)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(255, 255, 255, 0.1)',
          '&::before': {
            opacity: 1,
          },
        },
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(45deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.05) 100%)',
          opacity: 0,
          transition: 'opacity 0.3s ease',
          pointerEvents: 'none',
        },
      }}
    >
      <CardContent sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'medium', opacity: 0.9 }}>
            {title}
          </Typography>
          {icon && (
            <Box
              sx={{
                width: 48,
                height: 48,
                background: 'rgba(255, 255, 255, 0.15)',
                borderRadius: 3,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255, 255, 255, 0.2)',
                transition: 'all 0.3s ease',
                '&:hover': {
                  background: 'rgba(255, 255, 255, 0.25)',
                  transform: 'scale(1.1)',
                },
              }}
            >
              {icon}
            </Box>
          )}
        </Box>
        
        <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
          {value}
        </Typography>
        
        {subtitle && (
          <Typography variant="body2" sx={{ opacity: 0.8 }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
