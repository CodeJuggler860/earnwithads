'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  Switch,
  FormControlLabel,
  TextField,
  Button,
  Alert,
  Divider,
  Chip,
  Stack,
} from '@mui/material';
import {
  Build,
  Save,
  Cancel,
  Warning,
  Schedule,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { getMaintenanceConfig, setMaintenanceMode, MaintenanceConfig } from '@/lib/firebase-utils';
import { ThemeToggle } from '@/components/ThemeToggle';

export default function MaintenanceAdminPage() {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [isEnabled, setIsEnabled] = useState(false);
  const [title, setTitle] = useState('Under Maintenance');
  const [message, setMessage] = useState('We are currently performing maintenance. Please check back soon.');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Check if user is admin
  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/dashboard');
      }
    } else if (user && !userProfile) {
      // Still loading user profile
      return;
    } else {
      router.push('/');
    }
  }, [user, userProfile, router]);

  // Load current maintenance config
  useEffect(() => {
    const loadMaintenanceConfig = async () => {
      try {
        const config = await getMaintenanceConfig();
        if (config) {
          setIsEnabled(config.isEnabled);
          setTitle(config.title);
          setMessage(config.message);
          setEstimatedTime(config.estimatedTime || '');
        }
      } catch (error) {
        console.error('Error loading maintenance config:', error);
        setError('Failed to load maintenance configuration');
      }
    };

    if (userProfile?.role === 'admin') {
      loadMaintenanceConfig();
    }
  }, [userProfile]);

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await setMaintenanceMode(isEnabled, message, title, estimatedTime || undefined);
      setSuccess('Maintenance mode updated successfully!');
    } catch (error) {
      console.error('Error updating maintenance mode:', error);
      setError('Failed to update maintenance mode');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    // Reset form to current values
    setError('');
    setSuccess('');
  };

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <Box sx={{ 
        backdropFilter: 'blur(10px)',
        backgroundColor: 'rgba(255, 255, 255, 0.8)',
        borderBottom: '1px solid rgba(229, 231, 235, 0.5)',
        '&.dark': {
          backgroundColor: 'rgba(17, 24, 39, 0.8)',
          borderBottom: '1px solid rgba(55, 65, 81, 0.5)',
        },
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
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  borderRadius: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: 2,
                }}
              >
                <Build sx={{ color: 'white' }} />
              </Box>
              <Typography
                variant="h4"
                sx={{
                  fontWeight: 'bold',
                  background: 'linear-gradient(135deg, #1f2937 0%, #6b7280 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  '&.dark': {
                    background: 'linear-gradient(135deg, #ffffff 0%, #d1d5db 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                  },
                }}
              >
                Maintenance Admin
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <Button variant="outlined" onClick={() => router.push('/dashboard')}>
                Back to Dashboard
              </Button>
              <ThemeToggle />
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Main Content */}
      <Container maxWidth="md" sx={{ flex: 1, py: 4 }}>
        <Card sx={{ mb: 4 }}>
          <CardContent sx={{ p: 4 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Warning sx={{ color: 'warning.main', fontSize: 32 }} />
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                Maintenance Mode Control
              </Typography>
            </Box>

            <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
              Control the maintenance mode for your application. When enabled, all users will see a maintenance page instead of the normal app.
            </Typography>

            {/* Status */}
            <Box sx={{ mb: 4 }}>
              <Stack direction="row" spacing={2} alignItems="center">
                <Typography variant="h6">Status:</Typography>
                <Chip
                  label={isEnabled ? 'MAINTENANCE MODE ACTIVE' : 'NORMAL OPERATION'}
                  color={isEnabled ? 'error' : 'success'}
                  icon={isEnabled ? <Warning /> : <Build />}
                  sx={{ fontWeight: 'bold' }}
                />
              </Stack>
            </Box>

            {/* Enable/Disable Switch */}
            <FormControlLabel
              control={
                <Switch
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  color="error"
                  size="large"
                />
              }
              label={
                <Typography variant="h6" sx={{ fontWeight: 'medium' }}>
                  Enable Maintenance Mode
                </Typography>
              }
              sx={{ mb: 4 }}
            />

            <Divider sx={{ my: 4 }} />

            {/* Configuration Fields */}
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
              Maintenance Page Configuration
            </Typography>

            <Stack spacing={3}>
              <TextField
                fullWidth
                label="Page Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Under Maintenance"
                helperText="The main title shown on the maintenance page"
              />

              <TextField
                fullWidth
                label="Message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="We are currently performing maintenance. Please check back soon."
                multiline
                rows={3}
                helperText="The message displayed to users during maintenance"
              />

              <TextField
                fullWidth
                label="Estimated Completion Time (Optional)"
                value={estimatedTime}
                onChange={(e) => setEstimatedTime(e.target.value)}
                placeholder="e.g., 2 hours, 30 minutes, or 'Soon'"
                helperText="Optional estimated time when maintenance will be complete"
              />
            </Stack>

            {/* Alerts */}
            {error && (
              <Alert severity="error" sx={{ mt: 3 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ mt: 3 }}>
                {success}
              </Alert>
            )}

            {/* Action Buttons */}
            <Box sx={{ display: 'flex', gap: 2, mt: 4 }}>
              <Button
                variant="contained"
                color="primary"
                startIcon={<Save />}
                onClick={handleSave}
                disabled={saving}
                sx={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                  },
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>

              <Button
                variant="outlined"
                startIcon={<Cancel />}
                onClick={handleCancel}
                disabled={saving}
              >
                Cancel
              </Button>
            </Box>
          </CardContent>
        </Card>

        {/* Preview Card */}
        {isEnabled && (
          <Card>
            <CardContent sx={{ p: 4 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 3 }}>
                Preview
              </Typography>
              <Box sx={{ 
                p: 3, 
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
                backgroundColor: 'background.paper'
              }}>
                <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
                  {title}
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary', mb: 2 }}>
                  {message}
                </Typography>
                {estimatedTime && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Schedule sx={{ fontSize: 16, color: 'info.main' }} />
                    <Typography variant="body2" color="info.main">
                      Estimated completion: {estimatedTime}
                    </Typography>
                  </Box>
                )}
              </Box>
            </CardContent>
          </Card>
        )}
      </Container>
    </Box>
  );
}
