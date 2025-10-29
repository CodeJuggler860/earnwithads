'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
  CircularProgress,
  Tabs,
  Tab,
} from '@mui/material';
import {
  People,
  PlayCircle,
  TrendingUp,
  Settings,
  Add,
  Edit,
  Delete,
  Visibility,
  Block,
  CheckCircle,
  Warning,
  Dashboard as DashboardIcon,
  MonetizationOn,
  Assessment,
  Payment,
  WhatsApp,
  Store,
  SportsEsports,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  StatsCard, 
  ActionButton,
  AuthStatus,
  TabPanel,
} from '@/components';

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [ads, setAds] = useState<any[]>([]);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalAds: 0,
    totalEarnings: 0,
    pendingWithdrawals: 0,
  });

  // Check if user is admin
  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/dashboard');
      }
    } else if (user && !userProfile) {
      // Still loading user profile
      return;
    } else {
      router.push('/');
    }
  }, [user, userProfile, router]);

  // Load admin data
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadAdminData();
    }
  }, [userProfile]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      // Mock data for now - replace with actual Firebase calls
   
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
      case 'approved':
        return 'success';
      case 'pending':
        return 'warning';
      case 'inactive':
      case 'rejected':
        return 'error';
      default:
        return 'default';
    }
  };

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  if (loading) {
    return (
      <PageLayout title="Admin Dashboard">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout 
      title="Admin Dashboard"
    
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        {/* Welcome Section */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
            Admin Dashboard
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Manage users, ads, and monitor platform performance
          </Typography>
        </Box>

        {/* Quick Actions */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 3, mb: 6 }}>
          <ActionButton
            title="Manage Ads"
            subtitle="Create and manage advertisements for users to watch"
            icon={<Add />}
            onClick={() => router.push('/admin/ads')}
            color="primary"
          />
          
          <ActionButton
            title="User Management"
            subtitle="View and manage user accounts and permissions"
            icon={<People />}
            onClick={() => router.push('/admin/users')}
            color="secondary"
          />
          
          <ActionButton
            title="Maintenance Mode"
            subtitle="Enable/disable maintenance mode for the platform"
            icon={<Settings />}
            onClick={() => router.push('/admin/maintenance')}
            color="info"
          />
          
          <ActionButton
            title="Manage Plans"
            subtitle="Create and manage subscription plans for users"
            icon={<TrendingUp />}
            onClick={() => router.push('/admin/plans')}
            color="success"
          />
            
          <ActionButton
            title="Payment Methods"
            subtitle="Configure payment options for plan purchases"
            icon={<Payment />}
            onClick={() => router.push('/admin/payment-methods')}
            color="info"
          />
          
          <ActionButton
            title="Plan Requests"
            subtitle="Review and approve user plan purchase requests"
            icon={<CheckCircle />}
            onClick={() => router.push('/admin/plan-requests')}
            color="warning"
          />
          
          <ActionButton
            title="Withdrawal Requests"
            subtitle="Review and process user withdrawal requests"
            icon={<MonetizationOn />}
            onClick={() => router.push('/admin/withdrawals')}
            color="error"
          />
          
          <ActionButton
            title="WhatsApp Configuration"
            subtitle="Manage WhatsApp group and chat links"
            icon={<WhatsApp />}
            onClick={() => router.push('/admin/whatsapp-config')}
            color="success"
          />
          
          <ActionButton
            title="Store Configuration"
            subtitle="Configure the store URL for users to access"
            icon={<Store />}
            onClick={() => router.push('/admin/store-config')}
            color="primary"
          />
          
          <ActionButton
            title="Game Plans"
            subtitle="Manage game plans and configure game URLs"
            icon={<SportsEsports />}
            onClick={() => router.push('/admin/game-plans')}
            color="info"
          />
          
          <ActionButton
            title="Game Submissions"
            subtitle="Review and approve game screenshot submissions"
            icon={<PlayCircle />}
            onClick={() => router.push('/admin/game-submissions')}
            color="secondary"
          />
          
          <ActionButton
            title="Game Plan Requests"
            subtitle="Review and approve game plan purchase requests"
            icon={<CheckCircle />}
            onClick={() => router.push('/admin/game-plan-requests')}
            color="warning"
          />
        </Box>

       
      </Box>
    </PageLayout>
  );
}
