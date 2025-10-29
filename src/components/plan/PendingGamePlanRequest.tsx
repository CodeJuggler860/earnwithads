'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import {
  HourglassEmpty,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';
import { GamePlanRequest } from '@/data/gamePlanRequests';

interface PendingGamePlanRequestProps {
  request: GamePlanRequest;
}

export default function PendingGamePlanRequest({ request }: PendingGamePlanRequestProps) {
  const router = useRouter();
  const [status, setStatus] = useState<'pending' | 'approved' | 'rejected'>(request.status);

  useEffect(() => {
    setStatus(request.status);
  }, [request.status]);

  const getStatusIcon = () => {
    switch (status) {
      case 'approved':
        return <CheckCircle sx={{ fontSize: 60, color: 'success.main' }} />;
      case 'rejected':
        return <Cancel sx={{ fontSize: 60, color: 'error.main' }} />;
      default:
        return <HourglassEmpty sx={{ fontSize: 60, color: 'warning.main' }} />;
    }
  };

  const getStatusText = () => {
    switch (status) {
      case 'approved':
        return 'Game Plan Approved!';
      case 'rejected':
        return 'Game Plan Request Rejected';
      default:
        return 'Game Plan Request Pending';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'warning';
    }
  };

  if (status === 'approved') {
    return (
      <Card>
        <CardContent>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            {getStatusIcon()}
            <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 2, mb: 1 }}>
              {getStatusText()}
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              Your game plan has been approved! You can now access the game portal.
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => window.location.reload()}
              sx={{ mt: 2 }}
            >
              Refresh Page
            </Button>
          </Box>
        </CardContent>
      </Card>
    );
  }

  if (status === 'rejected') {
    return (
      <Card>
        <CardContent>
          <Box sx={{ textAlign: 'center', py: 4 }}>
            {getStatusIcon()}
            <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 2, mb: 1 }}>
              {getStatusText()}
            </Typography>
            {request.adminNotes && (
              <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>
                <Typography variant="subtitle2" gutterBottom>
                  <strong>Reason:</strong>
                </Typography>
                <Typography variant="body2">{request.adminNotes}</Typography>
              </Alert>
            )}
            <Button
              variant="contained"
              size="large"
              onClick={() => window.location.reload()}
              sx={{ mt: 2 }}
            >
              Try Again
            </Button>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Box sx={{ textAlign: 'center', py: 4 }}>
          {getStatusIcon()}
          <Typography variant="h4" sx={{ fontWeight: 'bold', mt: 2, mb: 1 }}>
            {getStatusText()}
          </Typography>
          <Typography variant="body1" color="text.secondary" paragraph>
            Please wait while we review your game plan request. You will be notified once it's approved.
          </Typography>
          
          <Box sx={{ mt: 4, p: 3, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h6" gutterBottom sx={{ textAlign: 'left' }}>
              Request Details
            </Typography>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, textAlign: 'left' }}>
              <Typography variant="body2" color="text.secondary">Game Plan:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {request.gamePlanTitle}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, textAlign: 'left' }}>
              <Typography variant="body2" color="text.secondary">Amount:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                Rs. {request.gamePlanPrice.toLocaleString()}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, textAlign: 'left' }}>
              <Typography variant="body2" color="text.secondary">Payment Method:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {request.paymentMethodTitle}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, textAlign: 'left' }}>
              <Typography variant="body2" color="text.secondary">Transaction ID:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium', fontFamily: 'monospace' }}>
                {request.transactionId}
              </Typography>
            </Box>
            
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1, textAlign: 'left' }}>
              <Typography variant="body2" color="text.secondary">Submitted:</Typography>
              <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                {request.createdAt.toLocaleDateString()} at {request.createdAt.toLocaleTimeString()}
              </Typography>
            </Box>
          </Box>

          {request.screenshotUrl && (
            <Box sx={{ mt: 3 }}>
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
                  src={request.screenshotUrl} 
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

          {request.status === 'pending' && (
            <Box sx={{ mt: 3 }}>
              <CircularProgress size={40} />
            </Box>
          )}
        </Box>
      </CardContent>
    </Card>
  );
}

