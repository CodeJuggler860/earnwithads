'use client';

import { useFirebase } from '@/contexts/FirebaseContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Button,
  Card,
  CardContent,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Alert,
  Switch,
  FormControlLabel,
  Paper,
  Chip,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  SportsEsports,
  Close,
} from '@mui/icons-material';
import {
  PageLayout,
} from '@/components';
import {
  getAllGamePlans,
  createGamePlan,
  updateGamePlan,
  deleteGamePlan,
} from '@/lib/firebase-utils';
import { GamePlan } from '@/data/gamePlans';

export default function GamePlansPage() {
  const { user, userProfile, loading } = useFirebase();
  const router = useRouter();
  const [gamePlans, setGamePlans] = useState<GamePlan[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingPlan, setEditingPlan] = useState<GamePlan | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: '',
    gameUrl: '',
    rewardAmount: '',
    isActive: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
    if (userProfile?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, loading, router, userProfile]);

  useEffect(() => {
    if (user) {
      loadGamePlans();
    }
  }, [user]);

  const loadGamePlans = async () => {
    try {
      const plans = await getAllGamePlans();
      setGamePlans(plans);
    } catch (error) {
      console.error('Error loading game plans:', error);
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleOpenDialog = (plan?: GamePlan) => {
    if (plan) {
      setEditingPlan(plan);
      setFormData({
        title: plan.title,
        description: plan.description,
        price: plan.price.toString(),
        gameUrl: plan.gameUrl,
        rewardAmount: plan.rewardAmount.toString(),
        isActive: plan.isActive,
      });
    } else {
      setEditingPlan(null);
      setFormData({
        title: '',
        description: '',
        price: '',
        gameUrl: '',
        rewardAmount: '',
        isActive: true,
      });
    }
    setError('');
    setShowDialog(true);
  };

  const handleCloseDialog = () => {
    setShowDialog(false);
    setEditingPlan(null);
    setError('');
  };

  const handleSubmit = async () => {
    setError('');
    
    // Validation
    if (!formData.title || !formData.description || !formData.price || !formData.gameUrl || !formData.rewardAmount) {
      setError('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      const planData = {
        title: formData.title,
        description: formData.description,
        price: parseFloat(formData.price),
        gameUrl: formData.gameUrl,
        rewardAmount: parseFloat(formData.rewardAmount),
        isActive: formData.isActive,
      };

      if (editingPlan) {
        await updateGamePlan(editingPlan.id, planData);
      } else {
        await createGamePlan(planData);
      }

      await loadGamePlans();
      handleCloseDialog();
    } catch (error) {
      console.error('Error saving game plan:', error);
      setError('Failed to save game plan. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (planId: string) => {
    if (!confirm('Are you sure you want to delete this game plan?')) {
      return;
    }

    try {
      await deleteGamePlan(planId);
      await loadGamePlans();
    } catch (error) {
      console.error('Error deleting game plan:', error);
      alert('Failed to delete game plan. Please try again.');
    }
  };

  if (loading || loadingPlans) {
    return (
      <Box sx={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center' 
      }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  return (
    <PageLayout 
      title="Game Plans Management"       
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
          <Typography variant="h5">Game Plans</Typography>
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => handleOpenDialog()}
          >
            Add Game Plan
          </Button>
        </Box>

        {gamePlans.length === 0 ? (
          <Alert severity="info">
            No game plans found. Create your first game plan to get started.
          </Alert>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' }, gap: 3 }}>
            {gamePlans.map((plan) => (
              <Card key={plan.id}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <SportsEsports color="primary" />
                      <Typography variant="h6">{plan.title}</Typography>
                    </Box>
                    <Chip
                      label={plan.isActive ? 'Active' : 'Inactive'}
                      color={plan.isActive ? 'success' : 'default'}
                      size="small"
                    />
                  </Box>
                  
                  <Typography variant="body2" color="text.secondary" paragraph>
                    {plan.description}
                  </Typography>

                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Price:</Typography>
                      <Typography variant="body2" fontWeight="bold">Rs. {plan.price}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Reward:</Typography>
                      <Typography variant="body2" fontWeight="bold" color="success.main">Rs. {plan.rewardAmount}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Game URL:</Typography>
                      <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>
                        {plan.gameUrl}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Edit />}
                      onClick={() => handleOpenDialog(plan)}
                      fullWidth
                    >
                      Edit
                    </Button>
                    <IconButton
                      color="error"
                      size="small"
                      onClick={() => handleDelete(plan.id)}
                    >
                      <Delete />
                    </IconButton>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}

        {/* Add/Edit Dialog */}
        <Dialog open={showDialog} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {editingPlan ? 'Edit Game Plan' : 'Add Game Plan'}
              <IconButton onClick={handleCloseDialog} size="small">
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            {error && (
              <Alert severity="error" sx={{ mb: 2 }}>
                {error}
              </Alert>
            )}
            
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
              <TextField
                label="Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                fullWidth
                required
              />
              
              <TextField
                label="Description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                fullWidth
                multiline
                rows={3}
                required
              />
              
              <TextField
                label="Price (Rs.)"
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                fullWidth
                required
              />
              
              <TextField
                label="Game URL"
                value={formData.gameUrl}
                onChange={(e) => setFormData({ ...formData, gameUrl: e.target.value })}
                fullWidth
                required
                placeholder="https://example.com/game"
              />
              
              <TextField
                label="Reward Amount (Rs.)"
                type="number"
                value={formData.rewardAmount}
                onChange={(e) => setFormData({ ...formData, rewardAmount: e.target.value })}
                fullWidth
                required
              />
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  />
                }
                label="Active"
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleCloseDialog}>Cancel</Button>
            <Button
              onClick={handleSubmit}
              variant="contained"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : editingPlan ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PageLayout>
  );
}

