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
  Chip,
  Link,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';
import {
  PlayCircle,
  OpenInNew,
  CheckCircle,
  Schedule,
  MonetizationOn,
  Visibility,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
  UserBlockWrapper,
} from '@/components';
import { 
  getActiveAds,
  getUserAdWatchesToday,
  recordAdWatch,
  getPlanById,
  Ad,
  getUserAdWatches,
  getWatchedAdIdsToday,
} from '@/lib/firebase-utils';

interface AdWithWatchCount extends Ad {
  watchesToday: number;
  canWatch: boolean;
  reward: number;
  alreadyWatched: boolean;
}

export default function WatchAdsPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [ads, setAds] = useState<AdWithWatchCount[]>([]);
  const [loadingAds, setLoadingAds] = useState(false);
  const [watchingAd, setWatchingAd] = useState<Ad | null>(null);
  const [watchModalOpen, setWatchModalOpen] = useState(false);
  const [watchUrl, setWatchUrl] = useState('');
  const [hasWatched, setHasWatched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Check authentication
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
  }, [user, loading, router]);

  // Load ads
  useEffect(() => {
    if (user) {
      loadAds();
    }
  }, [user]);

  const loadAds = async () => {
    if (!user || !userProfile) return;
    
    setLoadingAds(true);
    try {
      const activeAds = await getActiveAds();
      
      // Get total watches today for the user
      const totalWatchesToday = await getUserAdWatchesToday(user.uid);
      const canWatch = totalWatchesToday < 10; // Hardcoded 10 videos per day
      
      // Get user's plan reward amount
      let reward = 0;
      if (userProfile.planId) {
        const plan = await getPlanById(userProfile.planId);
        if (plan) {
          reward = plan.adsEarning;
        }
      }
      
      // Get today's watched ad IDs using server time
      const watchedAdIdsToday = Array.from(await getWatchedAdIdsToday(user.uid));
      
      // Add watch info to all ads
      const adsWithWatchCounts = activeAds.map((ad) => ({
        ...ad,
        watchesToday: totalWatchesToday,
        canWatch: canWatch && !watchedAdIdsToday.includes(ad.id),
        reward,
        alreadyWatched: watchedAdIdsToday.includes(ad.id),
      }));
      
      setAds(adsWithWatchCounts);
    } catch (error) {
      console.error('Error loading ads:', error);
    } finally {
      setLoadingAds(false);
    }
  };

  const handleWatchAd = (ad: Ad) => {
    setWatchingAd(ad);
    setWatchUrl(ad.watchUrl);
    setHasWatched(false);
    setError('');
    setWatchModalOpen(true);
  };

  const handleConfirmWatch = async () => {
    if (!user || !watchingAd) return;
    
    setSubmitting(true);
    setError('');
    
    try {
      // Record the ad watch
      await recordAdWatch(user.uid, watchingAd.id);
      
      // Close modal and reload ads
      setWatchModalOpen(false);
      setWatchingAd(null);
      setWatchUrl('');
      setHasWatched(false);
      
      // Reload ads to update watch counts
      await loadAds();
    } catch (error) {
      console.error('Error recording ad watch:', error);
      const message = (error as any)?.message || 'Failed to record ad watch. Please try again.';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const openWatchUrl = () => {
    if (watchUrl) {
      window.open(watchUrl, '_blank');
      setHasWatched(true);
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

  if (!user) {
    return <AuthStatus />;
  }

  return (
    <UserBlockWrapper>
      <PageLayout>
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <PlayCircle color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
            Watch Ads & Earn
          </Typography>
        </Box>

        {/* Info Card */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" sx={{ mb: 2 }}>
              How it works:
            </Typography>
            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <Typography variant="body2">
                • Click "Watch Ad" to open the advertisement link
              </Typography>
              <Typography variant="body2">
                • Watch the complete advertisement
              </Typography>
              <Typography variant="body2">
                • Click "I Have Watched" to confirm and earn money
              </Typography>
              <Typography variant="body2">
                • You can watch up to 10 ads per day (one time per ad)
              </Typography>
            </Box>
          </CardContent>
        </Card>

        {/* Available Ads */}
        <Typography variant="h5" sx={{ mb: 2, fontWeight: 'bold' }}>
          Available Ads
        </Typography>
        
        {loadingAds ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress />
          </Box>
        ) : ads.length === 0 ? (
          <Card>
            <CardContent sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body1" color="text.secondary">
                No ads available at the moment. Check back later!
              </Typography>
            </CardContent>
          </Card>
        ) : (
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(auto-fit, minmax(300px, 1fr))' }, gap: 3 }}>
            {ads.map((ad) => (
              <Card key={ad.id} sx={{ height: 'fit-content' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      {ad.title}
                    </Typography>
                    <Chip
                      label={`Rs. ${ad.reward}`}
                      color="success"
                      size="small"
                      icon={<MonetizationOn />}
                    />
                  </Box>
                  
                                     <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                     <Typography variant="body2" color="text.secondary">
                          Watches today: {ad.watchesToday}/10
                     </Typography>
                    {ad.alreadyWatched && (
                      <Chip
                        label="Already watched"
                        color="success"
                        size="small"
                        icon={<CheckCircle />}
                      />
                    )}
                    {!ad.canWatch && !ad.alreadyWatched && (
                      <Chip
                        label="Daily limit reached"
                        color="warning"
                        size="small"
                        icon={<Schedule />}
                      />
                    )}
                  </Box>
                  
                  <Button
                    fullWidth
                    variant="contained"
                    startIcon={<PlayCircle />}
                    onClick={() => handleWatchAd(ad)}
                    disabled={!ad.canWatch}
                  >
                    {ad.alreadyWatched ? 'Already Watched' : ad.canWatch ? 'Watch Ad' : 'Daily Limit Reached'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </Box>
        )}
      </Box>

      {/* Watch Ad Modal */}
      <Dialog 
        open={watchModalOpen} 
        onClose={() => setWatchModalOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>
          Watch Advertisement
        </DialogTitle>
        <DialogContent>
          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {error}
            </Alert>
          )}
          
          {watchingAd && (
            <Box>
                             <Typography variant="h6" sx={{ mb: 2 }}>
                 {watchingAd.title}
               </Typography>
               
               <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
                 <Typography variant="body2" color="success.main" sx={{ fontWeight: 'bold' }}>
                   Reward: Rs. {ads.find(ad => ad.id === watchingAd.id)?.reward || 0}
                 </Typography>
               </Box>
              
              <Alert severity="info" sx={{ mb: 3 }}>
                Please watch the complete advertisement before confirming. The link will open in a new tab.
              </Alert>
              
              <Button
                fullWidth
                variant="outlined"
                startIcon={<OpenInNew />}
                onClick={openWatchUrl}
                sx={{ mb: 2 }}
              >
                Open Advertisement Link
              </Button>
              
              {hasWatched && (
                <Alert severity="success" sx={{ mb: 2 }}>
                  Great! Now confirm that you have watched the complete advertisement.
                </Alert>
              )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWatchModalOpen(false)}>
            Cancel
          </Button>
          <Button 
            variant="contained" 
            startIcon={<CheckCircle />}
            onClick={handleConfirmWatch}
            disabled={!hasWatched || submitting}
          >
            {submitting ? <CircularProgress size={20} /> : 'I Have Watched'}
          </Button>
        </DialogActions>
      </Dialog>
    </PageLayout>
    </UserBlockWrapper>
  );
}
