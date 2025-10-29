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
  IconButton,
  Alert,
  CircularProgress,
  Grid,
} from '@mui/material';
import {
  Add,
  Edit,
  Delete,
  AccountBalance,
  Payment,
  CreditCard,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { PaymentMethod } from '@/data/paymentMethods';
import { 
  getPaymentMethods, 
  createPaymentMethod, 
  updatePaymentMethod, 
  deletePaymentMethod,
  seedDefaultPaymentMethods 
} from '@/lib/firebase-utils';

export default function AdminPaymentMethodsPage() {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [error, setError] = useState('');
  const [formData, setFormData] = useState<Partial<PaymentMethod>>({
    title: '',
    type: 'bank',
    accountTitle: '',
    accountNumber: '',
    bankName: '',
    description: '',
    isActive: true,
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

  // Load payment methods data
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadPaymentMethods();
    }
  }, [userProfile]);

  const loadPaymentMethods = async () => {
    setLoading(true);
    setError('');
    try {
      const fetchedPaymentMethods = await getPaymentMethods();
      setPaymentMethods(fetchedPaymentMethods);
    } catch (error) {
      console.error('Error loading payment methods:', error);
      setError('Failed to load payment methods. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddPaymentMethod = () => {
    setIsEditing(false);
    setError('');
    setFormData({
      title: '',
      type: 'bank',
      accountTitle: '',
      accountNumber: '',
      bankName: '',
      description: '',
      isActive: true,
    });
    setDialogOpen(true);
  };

  const handleEditPaymentMethod = (paymentMethod: PaymentMethod) => {
    setIsEditing(true);
    setSelectedPaymentMethod(paymentMethod);
    setError('');
    setFormData({
      title: paymentMethod.title,
      type: paymentMethod.type,
      accountTitle: paymentMethod.accountTitle,
      accountNumber: paymentMethod.accountNumber,
      bankName: paymentMethod.bankName,
      description: paymentMethod.description,
      isActive: paymentMethod.isActive,
    });
    setDialogOpen(true);
  };

  const handleSavePaymentMethod = async () => {
    setError('');
    try {
      if (isEditing && selectedPaymentMethod) {
        await updatePaymentMethod(selectedPaymentMethod.id, formData);
        await loadPaymentMethods();
      } else {
        await createPaymentMethod(formData as Omit<PaymentMethod, 'id' | 'createdAt' | 'updatedAt'>);
        await loadPaymentMethods();
      }
      setDialogOpen(false);
    } catch (error) {
      console.error('Error saving payment method:', error);
      setError('Failed to save payment method. Please try again.');
    }
  };

  const handleDeletePaymentMethod = async (paymentMethodId: string) => {
    setError('');
    try {
      await deletePaymentMethod(paymentMethodId);
      await loadPaymentMethods();
    } catch (error) {
      console.error('Error deleting payment method:', error);
      setError('Failed to delete payment method. Please try again.');
    }
  };

  const handleSeedDefaultPaymentMethods = async () => {
    setError('');
    try {
      await seedDefaultPaymentMethods();
      await loadPaymentMethods();
    } catch (error) {
      console.error('Error seeding default payment methods:', error);
      setError('Failed to seed default payment methods. Please try again.');
    }
  };

  const getPaymentMethodIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return <AccountBalance color="primary" />;
      case 'easypaisa':
      case 'jazzcash':
        return <Payment color="success" />;
      default:
        return <CreditCard color="info" />;
    }
  };

  const getPaymentMethodColor = (type: string) => {
    switch (type) {
      case 'bank':
        return 'primary';
      case 'easypaisa':
        return 'success';
      case 'jazzcash':
        return 'warning';
      default:
        return 'info';
    }
  };

  // Show loading or redirect if not admin
  if (!user || userProfile?.role !== 'admin') {
    return (
      <PageLayout title="Admin Payment Methods">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout 
      title="Manage Payment Methods"
      rightContent={<AuthStatus />}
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
              Manage Payment Methods
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Configure payment options for plan purchases
            </Typography>
          </Box>
          
          <Box sx={{ display: 'flex', gap: 2 }}>
          
            <Button
              variant="contained"
              startIcon={<Add />}
              onClick={handleAddPaymentMethod}
              sx={{
                background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                '&:hover': {
                  background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                },
              }}
            >
              Add Payment Method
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

        {/* Payment Methods List */}
        {!loading && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {paymentMethods.length === 0 ? (
              <Card>
                <CardContent sx={{ textAlign: 'center', py: 6 }}>
                  <Typography variant="h6" color="text.secondary" sx={{ mb: 2 }}>
                    No payment methods found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Add payment methods to enable plan purchases.
                  </Typography>
                </CardContent>
              </Card>
            ) : (
              paymentMethods.map((paymentMethod) => (
                <Card key={paymentMethod.id} sx={{ position: 'relative' }}>
                  <CardContent sx={{ p: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', flex: 1 }}>
                        {getPaymentMethodIcon(paymentMethod.type)}
                        <Box sx={{ ml: 2 }}>
                          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 1 }}>
                            {paymentMethod.title}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {paymentMethod.description}
                          </Typography>
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <IconButton size="small" color="primary" onClick={() => handleEditPaymentMethod(paymentMethod)}>
                          <Edit />
                        </IconButton>
                        <IconButton size="small" color="error" onClick={() => handleDeletePaymentMethod(paymentMethod.id)}>
                          <Delete />
                        </IconButton>
                      </Box>
                    </Box>

                    {/* Payment Method Details */}
                    <Grid container spacing={3} sx={{ mb: 3 }}>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                            Account Title
                          </Typography>
                          <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                            {paymentMethod.accountTitle}
                          </Typography>
                        </Box>
                      </Grid>
                      <Grid item xs={12} sm={6}>
                        <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                          <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                            Account Number
                          </Typography>
                          <Typography variant="body1" sx={{ fontWeight: 'medium', fontFamily: 'monospace' }}>
                            {paymentMethod.accountNumber}
                          </Typography>
                        </Box>
                      </Grid>
                      {paymentMethod.bankName && (
                        <Grid item xs={12} sm={6}>
                          <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                            <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                              Bank Name
                            </Typography>
                            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
                              {paymentMethod.bankName}
                            </Typography>
                          </Box>
                        </Grid>
                      )}
                    </Grid>

                    {/* Status and Type */}
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Chip
                          label={paymentMethod.type.toUpperCase()}
                          size="small"
                          color={getPaymentMethodColor(paymentMethod.type) as any}
                          variant="outlined"
                        />
                        <Chip
                          label={paymentMethod.isActive ? 'Active' : 'Inactive'}
                          size="small"
                          color={paymentMethod.isActive ? 'success' : 'error'}
                        />
                      </Box>
                      
                      <Typography variant="caption" color="text.secondary">
                        Created: {paymentMethod.createdAt.toLocaleDateString()}
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))
            )}
          </Box>
        )}

        {/* Add/Edit Payment Method Dialog */}
        <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle>
            {isEditing ? 'Edit Payment Method' : 'Add New Payment Method'}
          </DialogTitle>
          <DialogContent>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  fullWidth
                  label="Payment Method Title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
                <FormControl fullWidth>
                  <InputLabel>Payment Type</InputLabel>
                  <Select
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                    label="Payment Type"
                  >
                    <MenuItem value="bank">Bank Account</MenuItem>
                    <MenuItem value="easypaisa">EasyPaisa</MenuItem>
                    <MenuItem value="jazzcash">JazzCash</MenuItem>
                    <MenuItem value="other">Other</MenuItem>
                  </Select>
                </FormControl>
              </Box>
              
              <Box sx={{ display: 'flex', gap: 2 }}>
                <TextField
                  fullWidth
                  label="Account Title"
                  value={formData.accountTitle}
                  onChange={(e) => setFormData({ ...formData, accountTitle: e.target.value })}
                />
                <TextField
                  fullWidth
                  label="Account Number"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                />
              </Box>
              
              {formData.type === 'bank' && (
                <TextField
                  fullWidth
                  label="Bank Name"
                  value={formData.bankName}
                  onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                />
              )}
              
              <TextField
                fullWidth
                label="Description"
                multiline
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
              
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  />
                }
                label="Payment Method Active"
              />
            </Box>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSavePaymentMethod} variant="contained">
              {isEditing ? 'Update Payment Method' : 'Create Payment Method'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PageLayout>
  );
}
