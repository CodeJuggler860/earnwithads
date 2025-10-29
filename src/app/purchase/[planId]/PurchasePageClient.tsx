'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  ArrowBack,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { Plan } from '@/data/plans';
import { getPlans } from '@/lib/firebase-utils';
import PurchasePlanForm from '@/components/plan/PurchasePlanForm';

interface PurchasePageClientProps {
  planId: string;
}

export default function PurchasePageClient({ planId }: PurchasePageClientProps) {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user && planId) {
      loadPlan();
    } else if (!user) {
      router.push('/');
    }
  }, [user, planId, router]);

  const loadPlan = async () => {
    try {
      const plans = await getPlans();
      const foundPlan = plans.find(p => p.id === planId);
      
      if (foundPlan) {
        setPlan(foundPlan);
      } else {
        setError('Plan not found');
      }
    } catch (error) {
      console.error('Error loading plan:', error);
      setError('Failed to load plan details');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/buy-plan');
  };

  const handleSuccess = () => {
    router.push('/dashboard');
  };

  if (loading) {
    return (
      <PageLayout title="Purchase Plan">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  if (error || !plan) {
    return (
      <PageLayout title="Plan Not Found">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <Card sx={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
            <CardContent sx={{ p: 4 }}>
              <Alert severity="error" sx={{ mb: 3 }}>
                {error || 'Plan not found'}
              </Alert>
              <Button
                variant="contained"
                startIcon={<ArrowBack />}
                onClick={handleBack}
              >
                Back to Plans
              </Button>
            </CardContent>
          </Card>
        </Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout 
      title={`Purchase ${plan.title}`}
    
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%', maxWidth: 800, mx: 'auto' }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
          <Button
            startIcon={<ArrowBack />}
            onClick={handleBack}
            sx={{ mr: 2 }}
          >
            Back to Plans
          </Button>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 1 }}>
              Purchase {plan.title}
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Complete your purchase to start earning
            </Typography>
          </Box>
        </Box>

        {/* Plan Summary */}
        <Card sx={{ mb: 4 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 2 }}>
              Plan Summary
            </Typography>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="h6" color="primary" sx={{ fontWeight: 'bold' }}>
                  Rs. {plan.price.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  One-time Payment
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="h6" color="success.main" sx={{ fontWeight: 'bold' }}>
                  Rs. {plan.adsEarning.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Per Ad Watched
                </Typography>
              </Box>
              <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="h6" color="warning.main" sx={{ fontWeight: 'bold' }}>
                  {plan.indirectEarningLevels} Levels
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Indirect Earnings
                </Typography>
              </Box>
               <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
                <Typography variant="h6" color="warning.main" sx={{ fontWeight: 'bold' }}>
                  Rs. {plan.minWithdrawalLimit.toLocaleString()}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Minimum Withdrawal Limit
                </Typography>
              </Box>
            </Box>
          </CardContent>
        </Card>

        {/* Purchase Form */}
        <PurchasePlanForm
          plan={plan}
          onSuccess={handleSuccess}
          onCancel={handleBack}
        />
      </Box>
    </PageLayout>
  );
}
