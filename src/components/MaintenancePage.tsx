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
} from '@mui/material';
import {
  Build,
  Schedule,
  Warning,
} from '@mui/icons-material';
import { MaintenanceConfig } from '@/lib/firebase-utils';
import { ThemeToggle } from './ThemeToggle';

interface MaintenancePageProps {
  config: MaintenanceConfig;
}

export default function MaintenancePage({ config }: MaintenancePageProps) {
  const [timeElapsed, setTimeElapsed] = useState<string>('');

  useEffect(() => {
    const updateTimeElapsed = () => {
      const now = new Date();
      const updatedAt = config.updatedAt.toDate();
      const diff = now.getTime() - updatedAt.getTime();
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      
      if (hours > 0) {
        setTimeElapsed(`${hours}h ${minutes}m ago`);
      } else {
        setTimeElapsed(`${minutes}m ago`);
      }
    };

    updateTimeElapsed();
    const interval = setInterval(updateTimeElapsed, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [config.updatedAt]);

  return (
    <Box sx={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
      '&.dark': {
        background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
      },
    }}>
      {/* Header */}
      <Box sx={{ 
        backdropFilter: 'blur(10px)',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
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
                  width: 40,
                  height: 40,
                  background: 'rgba(255, 255, 255, 0.2)',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backdropFilter: 'blur(10px)',
                }}
              >
                <Build sx={{ color: 'white' }} />
              </Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 'bold',
                  color: 'white',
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
          backgroundColor: 'rgba(255, 255, 255, 0.9)',
          border: '1px solid rgba(255, 255, 255, 0.2)',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          '&.dark': {
            backgroundColor: 'rgba(30, 41, 59, 0.9)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
          },
        }}>
          <CardContent sx={{ p: 6, textAlign: 'center' }}>
            {/* Maintenance Icon */}
            <Box
              sx={{
                width: 80,
                height: 80,
                background: 'linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                mx: 'auto',
                mb: 4,
                boxShadow: '0 10px 30px rgba(255, 107, 107, 0.3)',
              }}
            >
              <Build sx={{ color: 'white', fontSize: 40 }} />
            </Box>

            {/* Status Chip */}
            <Chip
              icon={<Warning />}
              label="MAINTENANCE MODE"
              color="error"
              sx={{ mb: 3, fontWeight: 'bold' }}
            />

            {/* Title */}
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 3, color: 'text.primary' }}>
              {config.title}
            </Typography>

            {/* Message */}
            <Typography variant="h6" sx={{ color: 'text.secondary', mb: 4, lineHeight: 1.6 }}>
              {config.message}
            </Typography>

            {/* Estimated Time */}
            {config.estimatedTime && (
              <Alert 
                severity="info" 
                icon={<Schedule />}
                sx={{ mb: 4, textAlign: 'left' }}
              >
                <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                  Estimated completion: {config.estimatedTime}
                </Typography>
              </Alert>
            )}

            {/* Progress Indicator */}
            <Box sx={{ mb: 4 }}>
              <CircularProgress 
                size={60} 
                thickness={4}
                sx={{ 
                  color: 'primary.main',
                  mb: 2,
                }} 
              />
              <Typography variant="body2" color="text.secondary">
                We're working hard to get everything back up and running
              </Typography>
            </Box>

            {/* Last Updated */}
            <Typography variant="caption" color="text.secondary" sx={{ opacity: 0.7 }}>
              Last updated: {timeElapsed}
            </Typography>
          </CardContent>
        </Card>
      </Container>
    </Box>
  );
}
