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
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Store,
  Save,
  Refresh,
  OpenInNew,
  Link as LinkIcon,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { 
  getStoreConfig,
  setStoreConfig,
  StoreConfig,
} from '@/lib/firebase-utils';

export default function StoreConfigPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [config, setConfig] = useState<StoreConfig | null>(null);
  const [loadingConfig, setLoadingConfig] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    storeUrl: '',
    storeName: 'Store',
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

  // Load Store config
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadConfig();
    }
  }, [userProfile]);

  const loadConfig = async () => {
    setLoadingConfig(true);
    setError('');
    try {
      const storeConfig = await getStoreConfig();
      if (storeConfig) {
        setConfig(storeConfig);
        setFormData({
          storeUrl: storeConfig.storeUrl,
          storeName: storeConfig.storeName,
          isActive: storeConfig.isActive,
        });
      } else {
        // Set default values if no config exists
        setFormData({
          storeUrl: '',
          storeName: 'Store',
          isActive: true,
        });
      }
    } catch (error) {
      console.error('Error loading store config:', error);
      setError('Failed to load store configuration');
    } finally {
      setLoadingConfig(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.storeUrl.trim()) {
      setError('Store URL is required');
      return;
    }

    // Validate URL format
    try {
      new URL(formData.storeUrl);
    } catch {
      setError('Please enter a valid URL (including http:// or https://)');
      return;
    }
    
    if (!formData.storeName.trim()) {
      setError('Store name is required');
      return;
    }
    
    setSaving(true);
    setError('');
    setSuccess('');
    
    try {
      await setStoreConfig({
        storeUrl: formData.storeUrl.trim(),
        storeName: formData.storeName.trim(),
        isActive: formData.isActive,
      });
      
      setSuccess('Store configuration saved successfully!');
      await loadConfig(); // Reload to get updated data
    } catch (error) {
      console.error('Error saving store config:', error);
      setError('Failed to save store configuration');
    } finally {
      setSaving(false);
    }
  };

  const handleTestLink = () => {
    if (formData.storeUrl) {
      window.open(formData.storeUrl, '_blank');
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
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress />
        </Box>
      </PageLayout>
    );
  }

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  return  <PageLayout 
        title="Store Configuration"
        containerSx={{ 
          alignItems: 'flex-start', 
          justifyContent: 'flex-start',
          py: 6,
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 800, mx: 'auto' }}>
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', mb: 4, gap: 2 }}>
            <Store sx={{ fontSize: 40, color: 'primary.main' }} />
            <Box>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                Store Configuration
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Configure the store URL that users can access from their dashboard
              </Typography>
            </Box>
          </Box>

          {/* Current Status */}
          {config && (
            <Card sx={{ mb: 3, bgcolor: 'background.paper' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="h6" sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <LinkIcon /> Current Configuration
                  </Typography>
                  <Chip 
                    label={config.isActive ? 'Active' : 'Inactive'} 
                    color={config.isActive ? 'success' : 'default'}
                    size="small"
                  />
                </Box>
                <Divider sx={{ mb: 2 }} />
                <Box sx={{ display: 'grid', gap: 1 }}>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Store Name:</strong> {config.storeName}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Store URL:</strong>{' '}
                    <a href={config.storeUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'inherit' }}>
                      {config.storeUrl}
                    </a>
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    <strong>Last Updated:</strong> {formatDate(config.updatedAt)}
                  </Typography>
                </Box>
              </CardContent>
            </Card>
          )}

          {/* Configuration Form */}
          <Card>
            <CardContent>
              <form onSubmit={handleSave}>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                  {/* Store Name */}
                  <TextField
                    label="Store Name"
                    value={formData.storeName}
                    onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
                    placeholder="e.g., My Online Store"
                    fullWidth
                    required
                    helperText="The name displayed on the dashboard button"
                  />

                  {/* Store URL */}
                  <Box>
                    <TextField
                      label="Store URL"
                      value={formData.storeUrl}
                      onChange={(e) => setFormData({ ...formData, storeUrl: e.target.value })}
                      placeholder="https://yourstore.com"
                      fullWidth
                      required
                      helperText="The complete URL including http:// or https://"
                      InputProps={{
                        endAdornment: formData.storeUrl && (
                          <Tooltip title="Test Link">
                            <IconButton onClick={handleTestLink} size="small">
                              <OpenInNew fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        ),
                      }}
                    />
                  </Box>

                  {/* Active Toggle */}
                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        color="primary"
                      />
                    }
                    label={
                      <Box>
                        <Typography variant="body1">Enable Store Button</Typography>
                        <Typography variant="body2" color="text.secondary">
                          When enabled, users will see the store button on their dashboard
                        </Typography>
                      </Box>
                    }
                  />

                  {/* Error/Success Messages */}
                  {error && (
                    <Alert severity="error" onClose={() => setError('')}>
                      {error}
                    </Alert>
                  )}
                  
                  {success && (
                    <Alert severity="success" onClose={() => setSuccess('')}>
                      {success}
                    </Alert>
                  )}

                  {/* Action Buttons */}
                  <Box sx={{ display: 'flex', gap: 2, justifyContent: 'flex-end' }}>
                    <Button
                      variant="outlined"
                      startIcon={<Refresh />}
                      onClick={loadConfig}
                      disabled={loadingConfig || saving}
                    >
                      Reset
                    </Button>
                    <Button
                      type="submit"
                      variant="contained"
                      startIcon={<Save />}
                      disabled={saving || loadingConfig}
                    >
                      {saving ? <CircularProgress size={24} /> : 'Save Configuration'}
                    </Button>
                  </Box>
                </Box>
              </form>
            </CardContent>
          </Card>

          {/* Info Box */}
          <Card sx={{ mt: 3, bgcolor: 'info.main', color: 'info.contrastText' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
                <Store /> How it works
              </Typography>
              <Typography variant="body2">
                • Users will see an "Open Store" button on their dashboard<br />
                • Clicking the button will open the store URL in a new tab<br />
                • You can disable the button at any time using the toggle above<br />
                • Make sure to include the full URL with http:// or https://
              </Typography>
            </CardContent>
          </Card>
        </Box>
      </PageLayout>
  
 
}



