'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  Divider,
  Chip,
  Link,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  WhatsApp,
  Save,
  Refresh,
  OpenInNew,
  Link as LinkIcon,
  Group,
  Chat,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { 
  getWhatsAppConfig,
  setWhatsAppConfig,
  WhatsAppConfig,
} from '@/lib/firebase-utils';

export default function WhatsAppConfigPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [config, setConfig] = useState<WhatsAppConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    groupLink: '',
    chatLink: '',
    isActive: true,
  });

  // Check authentication and admin status
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    } else if (userProfile && userProfile.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, userProfile, loading, router]);

  // Load WhatsApp config
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadConfig();
    }
  }, [userProfile]);

  const loadConfig = async () => {
    setLoadingConfig(true);
    setError('');
    try {
      const whatsappConfig = await getWhatsAppConfig();
      if (whatsappConfig) {
        setConfig(whatsappConfig);
        setFormData({
          groupLink: whatsappConfig.groupLink,
          chatLink: whatsappConfig.chatLink,
          isActive: whatsappConfig.isActive,
        });
      } else {
        // Set default values if no config exists
        setFormData({
          groupLink: 'https://chat.whatsapp.com/G15dDnM5dE88ehL14tFORc',
          chatLink: '',
          isActive: true,
        });
      }
    } catch (error) {
      console.error('Error loading WhatsApp config:', error);
      setError('Failed to load WhatsApp configuration');
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.groupLink.trim() && !formData.chatLink.trim()) {
      setError('At least one WhatsApp link is required');
      return;
    }
    
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      await setWhatsAppConfig({
        groupLink: formData.groupLink.trim(),
        chatLink: formData.chatLink.trim(),
        isActive: formData.isActive,
      });
      
      setSuccess('WhatsApp configuration saved successfully!');
      await loadConfig(); // Reload to get updated data
    } catch (error) {
      console.error('Error saving WhatsApp config:', error);
      setError('Failed to save WhatsApp configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTestLink = (url: string) => {
    if (url) {
      window.open(url, '_blank');
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleString();
    } catch (error) {
      return 'N/A';
    }
  };

  if (loading) {
    return (
      <PageLayout>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      </PageLayout>
    );
  }

  if (!user || userProfile?.role !== 'admin') {
    return <AuthStatus />;
  }

  return (
    <PageLayout>
      <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <WhatsApp color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
            WhatsApp Configuration
          </Typography>
        </Box>

        {/* Current Configuration Status */}
        {config && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                <LinkIcon color="primary" />
                Current Configuration
              </Typography>
              
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                <Chip
                  label={config.isActive ? 'Active' : 'Inactive'}
                  color={config.isActive ? 'success' : 'error'}
                  size="small"
                />
                <Chip
                  label={`Updated: ${formatDate(config.updatedAt)}`}
                  variant="outlined"
                  size="small"
                />
              </Box>

              {config.groupLink && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Group Link:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Link href={config.groupLink} target="_blank" rel="noopener">
                      {config.groupLink}
                    </Link>
                    <Tooltip title="Test Link">
                      <IconButton
                        size="small"
                        onClick={() => handleTestLink(config.groupLink)}
                      >
                        <OpenInNew fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              )}

              {config.chatLink && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                    Chat Link:
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Link href={config.chatLink} target="_blank" rel="noopener">
                      {config.chatLink}
                    </Link>
                    <Tooltip title="Test Link">
                      <IconButton
                        size="small"
                        onClick={() => handleTestLink(config.chatLink)}
                      >
                        <OpenInNew fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </Box>
                </Box>
              )}
            </CardContent>
          </Card>
        )}

        {/* Configuration Form */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 1 }}>
              <Save color="primary" />
              Update Configuration
            </Typography>

            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}

            {success && (
              <Alert severity="success" sx={{ mb: 2 }}>
                {success}
              </Alert>
            )}

            <form onSubmit={handleSave}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                {/* Group Link */}
                <Box>
                  <Typography variant="subtitle1" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Group color="primary" />
                    WhatsApp Group Link
                  </Typography>
                  <TextField
                    fullWidth
                    label="Group Link"
                    value={formData.groupLink}
                    onChange={(e) => setFormData(prev => ({ ...prev, groupLink: e.target.value }))}
                    placeholder="https://chat.whatsapp.com/..."
                    helperText="The WhatsApp group link that users will join"
                    variant="outlined"
                  />
                </Box>

                <Divider />

                {/* Chat Link */}
                <Box>
                  <Typography variant="subtitle1" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <Chat color="primary" />
                    WhatsApp Chat Link
                  </Typography>
                  <TextField
                    fullWidth
                    label="Chat Link"
                    value={formData.chatLink}
                    onChange={(e) => setFormData(prev => ({ ...prev, chatLink: e.target.value }))}
                    placeholder="https://wa.me/..."
                    helperText="Direct WhatsApp chat link (optional)"
                    variant="outlined"
                  />
                </Box>

                <Divider />

                {/* Active Status */}
                <Box>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.isActive}
                        onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                        color="primary"
                      />
                    }
                    label="Enable WhatsApp Links"
                    sx={{ mb: 1 }}
                  />
                  <Typography variant="body2" color="text.secondary">
                    When enabled, WhatsApp links will be visible to users
                  </Typography>
                </Box>

                {/* Action Buttons */}
                <Box sx={{ display: 'flex', gap: 2, pt: 2 }}>
                  <Button
                    type="submit"
                    variant="contained"
                    startIcon={saving ? <CircularProgress size={20} /> : <Save />}
                    disabled={saving || loadingConfig}
                    sx={{ minWidth: 120 }}
                  >
                    {saving ? 'Saving...' : 'Save Configuration'}
                  </Button>
                  
                  <Button
                    variant="outlined"
                    startIcon={<Refresh />}
                    onClick={loadConfig}
                    disabled={loadingConfig}
                  >
                    Refresh
                  </Button>
                </Box>
              </Box>
            </form>
          </CardContent>
        </Card>

        {/* Help Section */}
        <Card sx={{ mt: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>
              How to Get WhatsApp Links
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                  For Group Link:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  1. Open WhatsApp and go to your group<br/>
                  2. Tap the group name at the top<br/>
                  3. Tap "Invite to group via link"<br/>
                  4. Copy the generated link
                </Typography>
              </Box>
              
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                  For Chat Link:
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  1. Open WhatsApp and go to the chat<br/>
                  2. Tap the contact/group name at the top<br/>
                  3. Scroll down and tap "Share contact" or use wa.me format<br/>
                  4. Use format: https://wa.me/[phone_number]
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>
      </Box>
    </PageLayout>
  );
}
