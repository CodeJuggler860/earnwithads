'use client';

import { useFirebase } from '@/contexts/FirebaseContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Grid,
  CircularProgress,
} from '@mui/material';
import {
  AccountBalance,
  TrendingUp,
  PlayCircle,
  Logout,
  Settings,
  PersonAdd,
  MoneyOff,
  Store,
  SportsEsports,
} from '@mui/icons-material';
import { signOutUser, getTotalWithdrawnAmount, getStoreConfig, StoreConfig } from '@/lib/firebase-utils';
import { 
  PageLayout, 
  StatsCard, 
  UserDetailsAccordion,
  ActionButton,
  AuthStatus,
  PlanWrapper,
  UserBlockWrapper,
} from '@/components';

export default function DashboardPage() {
  const { user, userProfile, loading,refreshUserProfile } = useFirebase();
  const router = useRouter();
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [storeConfig, setStoreConfig] = useState<StoreConfig | null>(null);

  useEffect(() => {
    refreshUserProfile();
  }, []);

  useEffect(() => {
    if (user) {
      loadTotalWithdrawn();
      loadStoreConfig();
    }
  }, [user]);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
     
    }
    if (userProfile?.role === 'admin') {
      router.push('/admin/dashboard');
    }
  }, [user, loading, router]);

  const loadTotalWithdrawn = async () => {
    if (!user) return;
    try {
      const withdrawn = await getTotalWithdrawnAmount(user.uid);
      setTotalWithdrawn(withdrawn);
    } catch (error) {
      console.error('Error loading total withdrawn:', error);
    }
  };

  const loadStoreConfig = async () => {
    try {
      const config = await getStoreConfig();
      setStoreConfig(config);
    } catch (error) {
      console.error('Error loading store config:', error);
    }
  };

  const handleOpenStore = () => {
    if (storeConfig?.storeUrl) {
      window.open(storeConfig.storeUrl, '_blank');
    }
  };

  const handleSignOut = async () => {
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
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center' 
      }}>
        <CircularProgress size={60} />
      </Box>
    );
  }

  if (!user) {
    return null; // Will redirect to login
  }

    return (
    <UserBlockWrapper>
      <PlanWrapper>
        <PageLayout 
          title="Dashboard"       
          containerSx={{ 
            alignItems: 'flex-start', 
            justifyContent: 'flex-start',
            py: 6,
          }}
        >
        <Box sx={{ width: '100%' }}>
          {/* User Details Accordion */}
          {userProfile && <UserDetailsAccordion userProfile={userProfile} />}

          {/* Stats Cards */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' }, gap: 4, mb: 6 }}>
            <StatsCard
              title="Current Balance"
              value={`Rs. ${userProfile?.balance || '0'}`}
              icon={<AccountBalance sx={{ color: 'white' }} />}
              color="primary"
            />
            
            <StatsCard
              title="Total Earnings"
              value={`Rs. ${userProfile?.totalEarnings || '0'}`}
              icon={<TrendingUp sx={{ color: 'white' }} />}
              color="success"
            />
            
            <StatsCard
              title="Direct Referral Earnings"
              value={`Rs. ${userProfile?.directReferralEarning || '0'}`}
              icon={<PlayCircle sx={{ color: 'white' }} />}
              color="secondary"
            />
             <StatsCard
              title="Indirect Referral Earnings"
              value={`Rs. ${userProfile?.indirectReferralEarning || '0'}`}
              icon={<PlayCircle sx={{ color: 'white' }} />}
              color="warning"
            />
            
            <StatsCard
              title="Ads Earnings"
              value={`Rs. ${userProfile?.adsWatchEarning || '0'}`}
              icon={<TrendingUp sx={{ color: 'white' }} />}
              color="info"
            />
              <StatsCard
              title="Bonus Earnings"
              value={`Rs. ${userProfile?.bonus || '0'}`}
              icon={<TrendingUp sx={{ color: 'white' }} />}
              color="success"
            />
            <StatsCard
              title="Game Earnings"
              value={`Rs. ${userProfile?.gameBonus || '0'}`}
              icon={<SportsEsports sx={{ color: 'white' }} />}
              color="info"
            />
               <StatsCard
                 title="Salary Program"
                 value={
                   userProfile?.salaryProgram != null
                     ? `Rs. ${userProfile.salaryProgram || '0'}`
                     : 'You need 100 active users to join the salary program'
                 }
                 icon={<TrendingUp sx={{ color: 'white' }} />}
                 color="info"
               />
            <StatsCard
              title="Ads Watched"
              value={userProfile?.adsWatched || 0}
              icon={<PlayCircle sx={{ color: 'white' }} />}
              color="warning"
            />
            <StatsCard
              title="Total Withdrawn"
              value={`Rs. ${totalWithdrawn || '0'}`}
              icon={<MoneyOff sx={{ color: 'white' }} />}
              color="error"
            />
          </Box>

          {/* Action Cards */}
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 4 }}>
            <ActionButton
              title="Switch Plan"
              subtitle="Switch to a different plan"
              icon={<PlayCircle />}
              onClick={() => router.push('/buy-plan')}
              color="primary"
            />
             
          <ActionButton
              title="Watch Ads & Earn"
              subtitle="Browse available ads and start earning money by watching them"
              icon={<PlayCircle />}
              onClick={() => router.push('/watch-ads')}
              color="primary"
            />
             
            <ActionButton
              title="Referral"
              subtitle="Refer a friend and earn money"
              icon={<PersonAdd />}
              onClick={() => router.push('/referral')}
              color="secondary"
            />
            <ActionButton
              title="Withdraw Earnings"
              subtitle={`Request a withdrawal of your earnings (min Rs. ${userProfile?.minWithdrawalLimit || 100})`}
              icon={<AccountBalance />}
              onClick={() => router.push('/withdrawals')}
              color="secondary"
              variant="outlined"

            />
            
            {storeConfig?.isActive && storeConfig?.storeUrl && (
              <ActionButton
                title={storeConfig.storeName || "Open Store"}
                subtitle="Visit our online store and shop now"
                icon={<Store />}
                onClick={handleOpenStore}
                color="success"
              />
            )}
            
            <ActionButton
              title="Game Portal"
              subtitle="Play games and earn rewards"
              icon={<SportsEsports />}
              onClick={() => router.push('/game-portal')}
              color="info"
            />
          
          </Box>
        </Box>
      </PageLayout>
    </PlanWrapper>
    </UserBlockWrapper>
  );
}
