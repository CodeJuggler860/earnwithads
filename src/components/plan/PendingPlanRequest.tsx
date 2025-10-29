'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Chip,
  Alert,
  CircularProgress,
  Button,
} from '@mui/material';
import {
  Pending,
  CheckCircle,
  Error,
  Schedule,
  Logout,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { PlanRequest } from '@/data/planRequests';
import { getUserPlanRequests, signOutUser } from '@/lib/firebase-utils';

interface PendingPlanRequestProps {
  onPlanActivated?: () => void;
}

export default function PendingPlanRequest({ onPlanActivated }: PendingPlanRequestProps) {
  const router = useRouter();
  const { user } = useFirebase();
  
  const [planRequests, setPlanRequests] = useState<PlanRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      loadUserPlanRequests();
    }
  }, [user]);

  const loadUserPlanRequests = async () => {
    try {
      const requests = await getUserPlanRequests(user!.uid);
      setPlanRequests(requests);
    } catch (error) {
      console.error('Error loading plan requests:', error);
      setError('Failed to load plan requests');
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Pending color="warning" />;
      case 'approved':
        return <CheckCircle color="success" />;
      case 'rejected':
        return <Error color="error" />;
      default:
        return <Schedule color="info" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'info';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return 'Under Review';
      case 'approved':
        return 'Approved';
      case 'rejected':
        return 'Rejected';
      default:
        return 'Unknown';
    }
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      router.push('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (error) {
    return (
      <Alert severity="error" sx={{ mb: 3 }}>
        {error}
      </Alert>
    );
  }

  if (planRequests.length === 0) {
    return null;
  }

  const latestRequest = planRequests[0]; // Most recent request

  return (
    <Box sx={{ 
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      p: 3,
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
    }}>
      <Card sx={{ maxWidth: 600, width: '100%', textAlign: 'center', position: 'relative' }}>
        {/* Logout Button */}
        <Button
          variant="outlined"
          startIcon={<Logout />}
          onClick={handleLogout}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 1,
            color: 'white',
            borderColor: 'rgba(255, 255, 255, 0.3)',
            '&:hover': {
              borderColor: 'white',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            },
          }}
        >
          Logout
        </Button>
        
        <CardContent sx={{ p: 4 }}>
          {getStatusIcon(latestRequest.status)}
          
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2, mt: 2 }}>
            Plan Request {getStatusText(latestRequest.status)}
          </Typography>
          
          <Chip
            label={getStatusText(latestRequest.status)}
            color={getStatusColor(latestRequest.status) as any}
            sx={{ mb: 3 }}
          />

          <Box sx={{ textAlign: 'left', mb: 3 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
              Request Details
            </Typography>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Plan:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {latestRequest.planTitle}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Amount:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                Rs. {latestRequest.planPrice.toLocaleString()}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Payment Method:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {latestRequest.paymentMethodTitle}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Transaction ID:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium', fontFamily: 'monospace' }}>
                {latestRequest.transactionId}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography variant="body2" color="text.secondary">Submitted:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {latestRequest.createdAt.toLocaleDateString()} at {latestRequest.createdAt.toLocaleTimeString()}
              </Typography>
            </Box>
          </Box>

          {latestRequest.screenshotUrl && (
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, textAlign: 'left' }}>
                Payment Screenshot
              </Typography>
              <Box sx={{ 
                border: '1px solid', 
                borderColor: 'divider', 
                borderRadius: 1, 
                overflow: 'hidden',
                maxWidth: '100%'
              }}>
                <img 
                  src={latestRequest.screenshotUrl} 
                  alt="Payment Screenshot"
                  style={{ 
                    width: '100%', 
                    height: 'auto', 
                    maxHeight: '300px',
                    objectFit: 'contain'
                  }}
                />
              </Box>
            </Box>
          )}

          {latestRequest.status === 'pending' && (
            <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
              <Typography variant="body2">
                <strong>Your plan request is under review</strong><br />
                • We're verifying your payment details<br />
                • This usually takes 24-48 hours<br />
                • You'll receive an email notification once reviewed<br />
                • Please be patient during this process
              </Typography>
            </Alert>
          )}

          {latestRequest.status === 'approved' && (
            <Alert severity="success" sx={{ mb: 3, textAlign: 'left' }}>
              <Typography variant="body2">
                <strong>Congratulations! Your plan has been activated</strong><br />
                • Your {latestRequest.planTitle} plan is now active<br />
                • You can start watching ads and earning money<br />
                • Your earning rates have been updated<br />
                • Welcome to the Earn with Ads community!
              </Typography>
            </Alert>
          )}

          {latestRequest.status === 'rejected' && (
            <Alert severity="error" sx={{ mb: 3, textAlign: 'left' }}>
              <Typography variant="body2">
                <strong>Your plan request was not approved</strong><br />
                {latestRequest.adminNotes && (
                  <>
                    <strong>Reason:</strong> {latestRequest.adminNotes}<br />
                  </>
                )}
                • Please check your payment details<br />
                • Ensure the transaction ID is correct<br />
                • You can submit a new request with correct information
              </Typography>
            </Alert>
          )}

          {latestRequest.adminNotes && latestRequest.status !== 'rejected' && (
            <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
              <Typography variant="body2">
                <strong>Admin Notes:</strong><br />
                {latestRequest.adminNotes}
              </Typography>
            </Alert>
          )}

          <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
            {latestRequest.status === 'approved' && (
              <Button
                variant="contained"
                onClick={() => window.location.reload()}
                sx={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                  },
                }}
              >
                Continue to Dashboard
              </Button>
            )}
            
            {latestRequest.status === 'rejected' && (
              <Button
                variant="contained"
                onClick={() => window.location.href = '/buy-plan'}
                sx={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                  },
                }}
              >
                Try Again
              </Button>
            )}
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
