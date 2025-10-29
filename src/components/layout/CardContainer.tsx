'use client';

import {
  Card,
  CardContent,
  Box,
} from '@mui/material';
import { ReactNode } from 'react';

interface CardContainerProps {
  children: ReactNode;
  maxWidth?: number | string;
  width?: number | string;
  padding?: number;
  elevation?: number;
  sx?: any;
}

export default function CardContainer({
  children,
  maxWidth = 400,
  width = '100%',
  padding = 4,
  elevation = 8,
  sx = {},
}: CardContainerProps) {
  return (
    <Card
      sx={{
        width,
        maxWidth,
        boxShadow: `0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)`,
        ...sx,
      }}
      elevation={elevation}
    >
      <CardContent sx={{ p: padding }}>
        {children}
      </CardContent>
    </Card>
  );
}
