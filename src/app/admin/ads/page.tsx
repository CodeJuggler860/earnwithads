'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
  Switch,
  FormControlLabel,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  PlayCircle,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { 
  getAllAds,
  createAd,
  updateAd,
  deleteAd,
  Ad,
} from '@/lib/firebase-utils';



export default function AdminAdsPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [ads, setAds] = useState<Ad[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Ad | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  
  // Form state
  const [formData, setFormData] = useState({
    title: '',
    watchUrl: '',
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

  // Load ads
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadAds();
    }
  }, [userProfile]);

  const loadAds = async () => {
    setLoadingAds(true);
    try {
      const allAds = await getAllAds();
      setAds(allAds);
    } catch (error) {
      console.error('Error loading ads:', error);
    } finally {
      setLoadingAds(false);
    }
  };

  const handleAddAd = () => {
    setEditingAd(null);
    setFormData({
      title: '',
      watchUrl: '',
      isActive: true,
    });
    setError('');
    setAdModalOpen(true);
  };

  const handleEditAd = (ad: Ad) => {
    setEditingAd(ad);
    setFormData({
      title: ad.title,
      watchUrl: ad.watchUrl,
      isActive: ad.isActive,
    });
    setError('');
    setAdModalOpen(true);
  };

  const handleDeleteAd = async (adId: string) => {
    if (!confirm('Are you sure you want to delete this ad?')) return;
    
    try {
      await deleteAd(adId);
      await loadAds();
    } catch (error) {
      console.error('Error deleting ad:', error);
    }
  };

  const handleSubmitAd = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (!formData.title.trim()) {
      setError('Title is required');
      return;
    }
    if (!formData.watchUrl.trim()) {
      setError('Watch URL is required');
      return;
    }
    
    setSubmitting(true);
    setError('');
    
    try {
      const adData = {
        title: formData.title.trim(),
        watchUrl: formData.watchUrl.trim(),
        isActive: formData.isActive,
      };
      
      if (editingAd) {
        await updateAd(editingAd.id, adData);
      } else {
        await createAd(adData);
      }
      
      // Close modal and reload ads
      setAdModalOpen(false);
      setEditingAd(null);
      await loadAds();
    } catch (error) {
      console.error('Error saving ad:', error);
      setError('Failed to save ad. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? 'success' : 'error';
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toISOString().split('T')[0];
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
      <Box sx={{ maxWidth: 1400, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <PlayCircle color="primary" sx={{ fontSize: 32 }} />
            <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
              Ad Management
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={handleAddAd}
          >
            Add New Ad
          </Button>
        </Box>

        {/* Stats */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2, mb: 3 }}>
          <Card>
            <CardContent>
              <Typography variant="h6" color="primary">
                Total Ads
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {ads.length}
              </Typography>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent>
              <Typography variant="h6" color="success.main">
                Active Ads
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {ads.filter(ad => ad.isActive).length}
              </Typography>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent>
              <Typography variant="h6" color="error.main">
                Inactive Ads
              </Typography>
              <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                {ads.filter(ad => !ad.isActive).length}
              </Typography>
            </CardContent>
          </Card>
        </Box>

        {/* Ads Table */}
        <Card>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>
              All Ads
            </Typography>
            
            {loadingAds ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : ads.length === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body1" color="text.secondary">
                  No ads created yet.
                </Typography>
              </Box>
            ) : (
              <TableContainer component={Paper} variant="outlined">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Title</TableCell>
                      <TableCell>Watch URL</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Created</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {ads.map((ad) => (
                      <TableRow key={ad.id}>
                        <TableCell>
                          <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                            {ad.title}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {ad.watchUrl.substring(0, 50)}...
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={ad.isActive ? 'Active' : 'Inactive'}
                            color={getStatusColor(ad.isActive) as any}
                            icon={ad.isActive ? <Visibility /> : <VisibilityOff />}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2">
                            {formatDate(ad.createdAt)}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Tooltip title="Edit Ad">
                              <IconButton
                                size="small"
                                onClick={() => handleEditAd(ad)}
                              >
                                <Edit />
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Ad">
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => handleDeleteAd(ad.id)}
                              >
                                <Delete />
                              </IconButton>
                            </Tooltip>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Add/Edit Ad Modal */}
      <Dialog 
        open={adModalOpen} 
        onClose={() => setAdModalOpen(false)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          {editingAd ? 'Edit Ad' : 'Add New Ad'}
        </DialogTitle>
        <form onSubmit={handleSubmitAd}>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            
            <TextField
              fullWidth
              label="Title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
              sx={{ mb: 2 }}
            />
            
            <TextField
              fullWidth
              label="Watch URL"
              value={formData.watchUrl}
              onChange={(e) => setFormData(prev => ({ ...prev, watchUrl: e.target.value }))}
              required
              placeholder="https://example.com/ad"
              sx={{ mb: 2 }}
            />
            
            <FormControlLabel
              control={
                <Switch
                  checked={formData.isActive}
                  onChange={(e) => setFormData(prev => ({ ...prev, isActive: e.target.checked }))}
                />
              }
              label="Active"
              sx={{ mt: 2 }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setAdModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              type="submit" 
              variant="contained" 
              disabled={submitting}
            >
              {submitting ? <CircularProgress size={20} /> : (editingAd ? 'Update Ad' : 'Create Ad')}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </PageLayout>
  );
}
