'use client';

import { useEffect, useState } from 'react';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  CircularProgress,
  Chip,
  Alert,
  Button,
  useTheme,
} from '@mui/material';
import {
  Block,
  Warning,
  ContactSupport,
  Logout,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { signOutUser } from '@/lib/firebase-utils';
import { useRouter } from 'next/navigation';
import { ThemeToggle } from './ThemeToggle';

interface UserBlockWrapperProps {
  children: React.ReactNode;
}

export default function UserBlockWrapper({ children }: UserBlockWrapperProps) {
  const { user, userProfile, loading } = useFirebase();
  const router = useRouter();
  const theme = useTheme();

  const handleSignOut = async () => {
    try {
      await signOutUser();
      router.push('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleContactSupport = () => {
    // You can implement contact support functionality here
    // For now, we'll just show an alert
    alert('Please contact support at support@earnwithads.xyz');
  };

  // Show loading while checking user status
  if (loading || (user && userProfile === null)) {
    return (
      <Box sx={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: theme.palette.mode === 'dark' 
          ? 'linear-gradient(135deg, #1e293b 0%, #334155 100%)'
          : 'linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%)',
      }}>
        <Box sx={{ 
          display: 'flex', 
          flexDirection: 'column', 
          alignItems: 'center', 
          gap: 2 
        }}>
          <CircularProgress 
            size={60} 
            sx={{ 
              color: theme.palette.primary.main,
              filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))',
            }} 
          />
          <Typography 
            variant="body1" 
            sx={{ 
              color: theme.palette.text.secondary,
              fontWeight: 500,
            }}
          >
            Checking account status...
          </Typography>
        </Box>
      </Box>
    );
  }

  // If user is blocked, show blocked page
  // Check for explicit true value, handle undefined/false cases
  const isUserBlocked = userProfile?.isBlocked === true;
  
  if (user && userProfile && isUserBlocked) {
    return (
      <Box sx={{ 
        minHeight: '100vh', 
        display: 'flex', 
        flexDirection: 'column',
        background: theme.palette.mode === 'dark'
          ? 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)'
          : 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
        position: 'relative',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: theme.palette.mode === 'dark'
            ? 'radial-gradient(circle at 20% 80%, rgba(220, 38, 38, 0.3) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(185, 28, 28, 0.3) 0%, transparent 50%)'
            : 'radial-gradient(circle at 20% 80%, rgba(239, 68, 68, 0.1) 0%, transparent 50%), radial-gradient(circle at 80% 20%, rgba(220, 38, 38, 0.1) 0%, transparent 50%)',
          pointerEvents: 'none',
        },
      }}>
        {/* Header */}
        <Box sx={{ 
          backdropFilter: 'blur(20px)',
          backgroundColor: theme.palette.mode === 'dark' 
            ? 'rgba(30, 41, 59, 0.8)' 
            : 'rgba(255, 255, 255, 0.8)',
          borderBottom: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
          position: 'relative',
          zIndex: 1,
        }}>
          <Container maxWidth="xl">
            <Box sx={{ 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'space-between',
              py: 2 
            }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 48,
                    height: 48,
                    background: theme.palette.mode === 'dark'
                      ? 'rgba(220, 38, 38, 0.2)'
                      : 'rgba(239, 68, 68, 0.1)',
                    borderRadius: 3,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(10px)',
                    border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(220, 38, 38, 0.3)' : 'rgba(239, 68, 68, 0.2)'}`,
                  }}
                >
                  <Block sx={{ 
                    color: theme.palette.error.main,
                    fontSize: 24,
                  }} />
                </Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 'bold',
                    color: theme.palette.text.primary,
                    background: theme.palette.mode === 'dark'
                      ? 'linear-gradient(135deg, #fca5a5 0%, #f87171 100%)'
                      : 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  }}
                >
                  Earn with Ads
                </Typography>
              </Box>
              <ThemeToggle />
            </Box>
          </Container>
        </Box>

        {/* Main Content */}
        <Container maxWidth="md" sx={{ 
          flex: 1, 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          py: 4 
        }}>
          <Card sx={{ 
            width: '100%', 
            maxWidth: 600,
            backdropFilter: 'blur(20px)',
            backgroundColor: theme.palette.mode === 'dark'
              ? 'rgba(30, 41, 59, 0.95)'
              : 'rgba(255, 255, 255, 0.95)',
            border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
            boxShadow: theme.palette.mode === 'dark'
              ? '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
              : '0 25px 50px -12px rgba(0, 0, 0, 0.15)',
            borderRadius: 4,
            overflow: 'hidden',
            position: 'relative',
            '&::before': {
              content: '""',
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              height: '4px',
              background: 'linear-gradient(90deg, #dc2626 0%, #b91c1c 50%, #dc2626 100%)',
            },
          }}>
            <CardContent sx={{ p: 6, textAlign: 'center' }}>
              {/* Block Icon */}
              <Box
                sx={{
                  width: 80,
                  height: 80,
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 4,
                  boxShadow: '0 10px 30px rgba(220, 38, 38, 0.3)',
                }}
              >
                <Block sx={{ color: 'white', fontSize: 40 }} />
              </Box>

              {/* Status Chip */}
              <Chip
                icon={<Warning />}
                label="ACCOUNT BLOCKED"
                color="error"
                sx={{ mb: 3, fontWeight: 'bold' }}
              />

              {/* Title */}
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 3, color: 'text.primary' }}>
                Account Suspended
              </Typography>

              {/* Message */}
              <Typography variant="h6" sx={{ color: 'text.secondary', mb: 4, lineHeight: 1.6 }}>
                Your account has been temporarily suspended by our administrators. 
                This action was taken due to a violation of our terms of service.
              </Typography>

              {/* User Info */}
              <Alert 
                severity="info" 
                sx={{ mb: 4, textAlign: 'left' }}
              >
                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                  <strong>Account:</strong> {userProfile?.email || user.email}
                </Typography>
                <Typography variant="body2" sx={{ mt: 1 }}>
                  If you believe this is an error, please contact our support team.
                </Typography>
              </Alert>

              {/* Action Buttons */}
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mb: 4 }}>
                <Button
                  variant="contained"
                  startIcon={<ContactSupport />}
                  onClick={handleContactSupport}
                  sx={{
                    background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                    '&:hover': {
                      background: 'linear-gradient(135deg, #2563eb 0%, #1e40af 100%)',
                    },
                  }}
                >
                  Contact Support
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<Logout />}
                  onClick={handleSignOut}
                  sx={{
                    borderColor: 'error.main',
                    color: 'error.main',
                    '&:hover': {
                      borderColor: 'error.dark',
                      backgroundColor: 'error.light',
                    },
                  }}
                >
                  Sign Out
                </Button>
              </Box>

              {/* Additional Information */}
              <Alert severity="warning" sx={{ textAlign: 'left' }}>
                <Typography variant="body2">
                  <strong>What happens next?</strong><br />
                  • Your account access has been restricted<br />
                  • You cannot watch ads or earn money<br />
                  • Contact support to appeal the suspension<br />
                  • Provide any relevant information to help resolve the issue
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Container>
      </Box>
    );
  }

  // If no user, show children (for public pages)
  if (!user) {
    return <>{children}</>;
  }

  // If user is not blocked, show normal content
  return <>{children}</>;
}
