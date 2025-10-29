'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Switch,
  FormControlLabel,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  CircularProgress,
  Alert,
} from '@mui/material';
import {
  Check,
  Add,
  Edit,
  Delete,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { Plan } from '@/data/plans';
import { getPlans, createPlan, updatePlan, deletePlan, seedDefaultPlans } from '@/lib/firebase-utils';

export default function AdminPlansPage() {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<Partial<Plan>>({
    title: '',
    price: 0,
    adsEarning: 0,
    refEarning: 0,
    indirectEarningLevels: 1,
    indirectEarningPercentages: [5],
    description: '',
    features: [''],
    isActive: true,
    minWithdrawalLimit: 0,
  });

  // Check admin access
  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/dashboard');
        return;
      }
    } else if (!user) {
      router.push('/');
      return;
    }
  }, [user, userProfile, router]);

  // Load plans data
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadPlans();
    }
  }, [userProfile]);

  const loadPlans = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedPlans = await getPlans();
      setPlans(fetchedPlans);
    } catch (error) {
      console.error('Error loading plans:', error);
      setError('Failed to load plans. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlan = () => {
    setIsEditing(false);
    setError('');
    setFormData({
      title: '',
      price: 0,
      adsEarning: 0,
      refEarning: 0,
      indirectEarningLevels: 1,
      indirectEarningPercentages: [5],
      description: '',
      features: [''],
      isActive: true,
      minWithdrawalLimit: 0,
    });
    setDialogOpen(true);
  }; 

  const handleEditPlan = (plan: Plan) => {
    setIsEditing(true);
    setSelectedPlan(plan);
    setError('');
    setFormData({
      title: plan.title,
      price: plan.price,
      adsEarning: plan.adsEarning,
      refEarning: plan.refEarning,
      indirectEarningLevels: plan.indirectEarningLevels,
      indirectEarningPercentages: [...plan.indirectEarningPercentages],
      description: plan.description,
      features: [...plan.features],
      isActive: plan.isActive,
      minWithdrawalLimit: plan.minWithdrawalLimit,
    });
    setDialogOpen(true);
  };

  const handleSavePlan = async () => {
    setError('');
    try {
      if (isEditing && selectedPlan) {
        await updatePlan(selectedPlan.id, formData);
        await loadPlans();
      } else {
        await createPlan(formData as Omit<Plan, 'id' | 'createdAt' | 'updatedAt'>);
        await loadPlans();
      }
      setDialogOpen(false);
    } catch (error) {
      console.error('Error saving plan:', error);
      setError('Failed to save plan. Please try again.');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    setError('');
    try {
      await deletePlan(planId);
      await loadPlans();
    } catch (error) {
      console.error('Error deleting plan:', error);
      setError('Failed to delete plan. Please try again.');
    }
  };

  const handleSeedDefaultPlans = async () => {
    setError('');
    try {
      await seedDefaultPlans();
      await loadPlans();
    } catch (error) {
      console.error('Error seeding default plans:', error);
      setError('Failed to seed default plans. Please try again.');
    }
  };

  const updateIndirectEarningLevels = (levels: number) => {
    const percentages = Array.from({ length: levels }, (_, i) => 
      formData.indirectEarningPercentages?.[i] || 5
    );
    setFormData({ ...formData, indirectEarningLevels: levels, indirectEarningPercentages: percentages });
  };

  const updateIndirectEarningPercentage = (level: number, percentage: number) => {
    const percentages = [...(formData.indirectEarningPercentages || [])];
    percentages[level] = percentage;
    setFormData({ ...formData, indirectEarningPercentages: percentages });
  };

  const updateFeature = (index: number, value: string) => {
    const features = [...(formData.features || [])];
    features[index] = value;
    setFormData({ ...formData, features });
  };

  const addFeature = () => {
    const features = [...(formData.features || []), ''];
    setFormData({ ...formData, features });
  };

  const removeFeature = (index: number) => {
    const features = formData.features?.filter((_, i) => i !== index) || [];
    setFormData({ ...formData, features });
  };

  // Show loading or redirect if not admin
  if (!user || userProfile?.role !== 'admin') {
    return (
      <PageLayout title="Admin Plans">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout 
      title="Manage Subscription Plans"
         
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 6 }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
              Manage Subscription Plans
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Create and manage subscription plans for your users
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleAddPlan}
              sx={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                },
              }}
            >
              Add New Plan
            </Button>
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Loading State */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
            <CircularProgress size={60} />
          </Box>
        )}

        {/* Plans List */}
        {!loading && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {plans.length === 0 ? (
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 6 }}>
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                    No plans found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Create your first subscription plan to get started.
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              plans.map((plan) => (
                <Card key={plan.id} sx={{ position: 'relative' }}>
                  {plan.price > 0 && (
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 16,
                        right: 16,
                        background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                        color: 'white',
                        px: 2,
                        py: 0.5,
                        borderRadius: 2,
                        fontSize: '0.875rem',
                        fontWeight: 'bold',
                      }}
                    >
                      Rs. {plan.price.toLocaleString()}
                    </Box>
                  )}
                  
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box>
                        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                          {plan.title}
                        </Typography>
                        <Typography variant="body1" color="text.secondary">
                          {plan.description}
                        </Typography>
                      </Box>
                      
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton size="small" color="primary" onClick={() => handleEditPlan(plan)}>
                          <Edit />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDeletePlan(plan.id)}>
                          <Delete />
                        </IconButton>
                      </Box>
                    </Box>

                    {/* Earning Stats */}
                    <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
                      <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'primary.50', borderRadius: 2, flex: 1 }}>
                        <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                          Rs. {plan.adsEarning.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Per Ad
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'success.50', borderRadius: 2, flex: 1 }}>
                        <Typography variant="h6" color="success.main" sx={{ fontWeight: 'bold' }}>
                          Rs. {plan.refEarning.toLocaleString()}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Direct Ref
                        </Typography>
                      </Box>
                      <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'warning.50', borderRadius: 2, flex: 1 }}>
                        <Typography variant="h6" color="warning.main" sx={{ fontWeight: 'bold' }}>
                          Rs. {plan.minWithdrawalLimit?.toLocaleString() || '0'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Min Withdrawal
                        </Typography>
                      </Box>
                    </Box>

                    {/* Indirect Earning Levels */}
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 1 }}>
                        Indirect Referral Earnings ({plan.indirectEarningLevels} levels)
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                        {plan.indirectEarningPercentages.map((percentage, index) => (
                          <Chip
                            key={index}
                            label={`Level ${index + 1}: ${percentage}%`}
                            size="small"
                            color="info"
                            variant="outlined"
                          />
                        ))}
                      </Box>
                    </Box>

                    {/* Features */}
                    <List dense sx={{ mb: 3 }}>
                      {plan.features.map((feature, index) => (
                        <ListItem key={index} sx={{ px: 0 }}>
                          <ListItemIcon sx={{ minWidth: 32 }}>
                            <Check color="success" fontSize="small" />
                          </ListItemIcon>
                          <ListItemText 
                            primary={feature}
                            primaryTypographyProps={{ variant: 'body2' }}
                          />
                        </ListItem>
                      ))}
                    </List>

                    {/* Status */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Chip
                        label={plan.isActive ? 'Active' : 'Inactive'}
                        color={plan.isActive ? 'success' : 'error'}
                        size="small"
                      />
                      
                      <Typography variant="caption" color="text.secondary">
                        Created: {plan.createdAt.toLocaleDateString()}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))
            )}
          </Box>
        )}

        {/* Add/Edit Plan Dialog */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            {isEditing ? 'Edit Plan' : 'Add New Plan'}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  fullWidth
                  label="Plan Title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
                <TextField
                  fullWidth
                  label="Price"
                  type="number"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                  InputProps={{ startAdornment: 'Rs.' }}
                />
              </Box>
              
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  fullWidth
                  label="Ad Earning (per ad)"
                  type="number"
                  value={formData.adsEarning}
                  onChange={(e) => setFormData({ ...formData, adsEarning: parseFloat(e.target.value) || 0 })}
                  InputProps={{ startAdornment: 'Rs.' }}
                />
                <TextField
                  fullWidth
                  label="Direct Referral Earning"
                  type="number"
                  value={formData.refEarning}
                  onChange={(e) => setFormData({ ...formData, refEarning: parseFloat(e.target.value) || 0 })}
                  InputProps={{ startAdornment: 'Rs.' }}
                />
              </Box>
              
              <TextField
                fullWidth
                label="Minimum Withdrawal Limit"
                type="number"
                value={formData.minWithdrawalLimit}
                onChange={(e) => setFormData({ ...formData, minWithdrawalLimit: parseFloat(e.target.value) || 0 })}
                InputProps={{ startAdornment: 'Rs.' }}
                helperText="Minimum amount required for withdrawal"
              />
              
              <FormControl fullWidth>
                <InputLabel>Indirect Earning Levels</InputLabel>
                <Select
                  value={formData.indirectEarningLevels}
                  onChange={(e) => updateIndirectEarningLevels(e.target.value as number)}
                  label="Indirect Earning Levels"
                >
                  {[1, 2, 3, 4, 5].map((level) => (
                    <MenuItem key={level} value={level}>
                      {level} Level{level > 1 ? 's' : ''}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 'bold', mb: 2 }}>
                  Indirect Earning Percentages
                </Typography>
                <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  {Array.from({ length: formData.indirectEarningLevels || 1 }, (_, i) => (
                    <TextField
                      key={i}
                      label={`Level ${i + 1} %`}
                      type="number"
                      value={formData.indirectEarningPercentages?.[i] || 0}
                      onChange={(e) => updateIndirectEarningPercentage(i, parseFloat(e.target.value) || 0)}
                      InputProps={{ endAdornment: '%' }}
                      sx={{ minWidth: 120 }}
                    />
                  ))}
                </Box>
              </Box>
              
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              
              <Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 'bold' }}>
                    Features
                  </Typography>
                  <Button size="small" onClick={addFeature} startIcon={<Add />}>
                    Add Feature
                  </Button>
                </Box>
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                  {formData.features?.map((feature, index) => (
                    <Box key={index} sx={{ display: 'flex', gap: 1 }}>
                      <TextField
                        fullWidth
                        label={`Feature ${index + 1}`}
                        value={feature}
                        onChange={(e) => updateFeature(index, e.target.value)}
                      />
                      <IconButton 
                        size="small" 
                        color="error" 
                        onClick={() => removeFeature(index)}
                        disabled={formData.features?.length === 1}
                      >
                        <Delete />
                      </IconButton>
                    </Box>
                  ))}
                </Box>
              </Box>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  />
                }
                label="Plan Active"
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePlan} variant="contained">
              {isEditing ? 'Update Plan' : 'Create Plan'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PageLayout>
  );
}
