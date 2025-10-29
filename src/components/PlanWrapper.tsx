'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Button,
  Card,
  CardContent,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  Lock,
  ShoppingCart,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { getPlans, signOutUser, getUserPlanRequests, getWhatsAppConfig } from '@/lib/firebase-utils';
import { Plan } from '@/data/plans';
import PendingPlanRequest from './plan/PendingPlanRequest';

interface PlanWrapperProps {
  children: React.ReactNode;
}

export default function PlanWrapper({ children }: PlanWrapperProps) {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [userPlan, setUserPlan] = useState<Plan | null>(null);
  const [hasPendingRequest, setHasPendingRequest] = useState(false);
  const [whatsappConfig, setWhatsappConfig] = useState<any>(null);

  useEffect(() => {
    if (user && userProfile) {
      loadPlansAndCheckUserPlan();
    } else {
      setLoading(false);
    }
  }, [user, userProfile]);

  const loadPlansAndCheckUserPlan = async () => {
    try {
      const fetchedPlans = await getPlans();
      setPlans(fetchedPlans);
      
      // Load WhatsApp config
      const config = await getWhatsAppConfig();
      setWhatsappConfig(config);
      
      // Check if user has an active plan
      if (userProfile?.planId) {
        // Find the plan by planId
        const plan = fetchedPlans.find(p => p.id === userProfile.planId);
        setUserPlan(plan || null);
      } else {
        setUserPlan(null);
      }

      // Check for pending plan requests
      if (user && userProfile?.role !== 'admin') {
        const userRequests = await getUserPlanRequests(user.uid);
        const hasPending = userRequests.some(request => request.status === 'pending');
        setHasPendingRequest(hasPending);
      }
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyPlan = () => {
    router.push('/buy-plan');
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
      <Box sx={{ 
        display: 'flex', 
        justifyContent: 'center', 
        alignItems: 'center', 
        minHeight: '50vh' 
      }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

           // If user has a pending request, show the pending request page
         if (hasPendingRequest && userProfile?.role !== 'admin') {
           return <PendingPlanRequest onPlanActivated={loadPlansAndCheckUserPlan} />;
         }

         // If user doesn't have a plan and is not admin, show the no plan message
         if (!userPlan && userProfile?.role !== 'admin') {
    return (
      <Box sx={{ 
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}>
        <Card sx={{ maxWidth: 500, width: '100%', textAlign: 'center' }}>
          <CardContent sx={{ p: 4 }}>
            <Lock sx={{ fontSize: 64, color: 'warning.main', mb: 2 }} />
            
            <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2 }}>
              No Active Plan
            </Typography>
            
            <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
              You don't have an active subscription plan. Please purchase a plan to continue using our services and start earning money.
            </Typography>

            <Alert severity="info" sx={{ mb: 3, textAlign: 'left' }}>
              <Typography variant="body2">
                <strong>Why do you need a plan?</strong><br />
                • Access to ad watching features<br />
                • Earn money through referrals<br />
                • Unlock higher earning rates<br />
                • Access to premium features
              </Typography>
            </Alert>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, justifyContent: 'center' }}>
              <Button
                variant="contained"
                size="large"
                startIcon={<ShoppingCart />}
                onClick={handleBuyPlan}
                sx={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                  },
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                }}
              >
                Buy a Plan Now
              </Button>
              
              <Button
                variant="outlined"
                size="large"
                onClick={handleLogout}
                sx={{
                  borderColor: '#ef4444',
                  color: '#ef4444',
                  px: 4,
                  py: 1.5,
                  fontSize: '1.1rem',
                  '&:hover': {
                    borderColor: '#dc2626',
                    backgroundColor: '#fef2f2',
                  },
                }}
              >
                Logout
              </Button>
              {whatsappConfig?.groupLink && (
                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => {
                    window.open(whatsappConfig.groupLink, '_blank');
                  }}
                  sx={{
                    borderColor: '#ef4444',
                    color: '#ef4444',
                    px: 4,
                    py: 1.5,
                    fontSize: '1.1rem',
                  }}
                >
                  Join Group
                </Button>
              )}
            </Box>
          </CardContent>
        </Card>
      </Box>
    );
  }

  // If user has a plan, render the children
  return <>{children}</>;
}
