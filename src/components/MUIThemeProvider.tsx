'use client';

import { createTheme, ThemeProvider as MUIThemeProviderBase } from '@mui/material/styles';
import { useTheme } from './ThemeProvider';
import { ReactNode } from 'react';

interface MUIThemeProviderProps {
  children: ReactNode;
}

export function MUIThemeProvider({ children }: MUIThemeProviderProps) {
  const { theme } = useTheme();

  const muiTheme = createTheme({
    palette: {
      mode: theme,
      primary: {
        main: '#3B82F6', // Blue
        light: '#60A5FA',
        dark: '#2563EB',
        contrastText: '#ffffff',
      },
      secondary: {
        main: '#8B5CF6', // Purple
        light: '#A78BFA',
        dark: '#7C3AED',
        contrastText: '#ffffff',
      },
      success: {
        main: '#10B981', // Green
        light: '#34D399',
        dark: '#059669',
        contrastText: '#ffffff',
      },
      error: {
        main: '#EF4444', // Red
        light: '#F87171',
        dark: '#DC2626',
        contrastText: '#ffffff',
      },
      warning: {
        main: '#F59E0B', // Yellow
        light: '#FBBF24',
        dark: '#D97706',
        contrastText: '#ffffff',
      },
      info: {
        main: '#3B82F6', // Blue
        light: '#60A5FA',
        dark: '#2563EB',
        contrastText: '#ffffff',
      },
      background: {
        default: theme === 'light' ? '#F8FAFC' : '#0F172A',
        paper: theme === 'light' ? '#FFFFFF' : '#1E293B',
      },
      text: {
        primary: theme === 'light' ? '#1F2937' : '#F8FAFC',
        secondary: theme === 'light' ? '#6B7280' : '#94A3B8',
      },
      divider: theme === 'light' ? '#E5E7EB' : '#374151',
    },
    typography: {
      fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
      h1: {
        fontSize: '2.5rem',
        fontWeight: 700,
        lineHeight: 1.2,
      },
      h2: {
        fontSize: '2rem',
        fontWeight: 600,
        lineHeight: 1.3,
      },
      h3: {
        fontSize: '1.75rem',
        fontWeight: 600,
        lineHeight: 1.4,
      },
      h4: {
        fontSize: '1.5rem',
        fontWeight: 600,
        lineHeight: 1.4,
      },
      h5: {
        fontSize: '1.25rem',
        fontWeight: 600,
        lineHeight: 1.4,
      },
      h6: {
        fontSize: '1rem',
        fontWeight: 600,
        lineHeight: 1.4,
      },
      body1: {
        fontSize: '1rem',
        lineHeight: 1.6,
      },
      body2: {
        fontSize: '0.875rem',
        lineHeight: 1.6,
      },
    },
    shape: {
      borderRadius: 12,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: theme === 'light' ? '#F8FAFC' : '#0F172A',
            backgroundImage: theme === 'light' 
              ? 'linear-gradient(135deg, #f8fafc 0%, #ffffff 50%, #dbeafe 100%)'
              : 'linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%)',
            minHeight: '100vh',
            transition: 'all 0.5s ease',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: 'none',
            fontWeight: 600,
            borderRadius: 12,
            padding: '12px 24px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            '&:hover': {
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
              transform: 'translateY(-1px)',
            },
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: 16,
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
            border: `1px solid ${theme === 'light' ? '#E5E7EB' : '#374151'}`,
          },
        },
      },
      MuiTextField: {
        styleOverrides: {
          root: {
            '& .MuiOutlinedInput-root': {
              borderRadius: 12,
            },
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            borderRadius: 16,
          },
        },
      },
    },
  });

  return <MUIThemeProviderBase theme={muiTheme}>{children}</MUIThemeProviderBase>;
}
