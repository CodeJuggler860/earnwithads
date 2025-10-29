'use client';

import {
  Box,
  Container,
} from '@mui/material';
import { ReactNode } from 'react';
import AppHeader from './AppHeader';

interface PageLayoutProps {
  children: ReactNode;
  title?: string;
  logo?: string;
  showThemeToggle?: boolean;
  showSignOut?: boolean;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  containerSx?: any;
}

export default function PageLayout({
  children,
  title,
  logo,
  showThemeToggle = true,
  showSignOut = true,
  maxWidth = 'xl',
  containerSx = {},
}: PageLayoutProps) {
  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <AppHeader
        title={title}
        logo={logo}
        showThemeToggle={showThemeToggle}
        showSignOut={showSignOut}
      />
      
      <Container 
        maxWidth={maxWidth} 
        sx={{ 
          flex: 1, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          py: 4,
          ...containerSx,
        }}
      >
        {children}
      </Container>
    </Box>
  );
}
