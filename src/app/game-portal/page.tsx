'use client';

import { useFirebase } from '@/contexts/FirebaseContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Alert,
  Button,
  Card,
  CardContent,
  TextField,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material';
import {
  SportsEsports,
  CloudUpload,
  PlayArrow,
  CheckCircle,
  Cancel,
  HourglassEmpty,
} from '@mui/icons-material';
import {
  PageLayout,
  PlanWrapper,
  UserBlockWrapper,
} from '@/components';
import {
  getGamePlanById,
  submitGameScreenshot,
  getUserPendingSubmission,
  getUserGameSubmissions,
  getGamePlans,
  getUserGamePlanRequests,
} from '@/lib/firebase-utils';
import { GamePlan } from '@/data/gamePlans';
import { GameSubmission } from '@/data/gameSubmissions';
import { GamePlanRequest } from '@/data/gamePlanRequests';
import PurchaseGamePlanForm from '@/components/plan/PurchaseGamePlanForm';
import PendingGamePlanRequest from '@/components/plan/PendingGamePlanRequest';

export default function GamePortalPage() {
  const { user, userProfile, loading, refreshUserProfile } = useFirebase();
  const router = useRouter();
  const [gamePlan, setGamePlan] = useState<GamePlan | null>(null);
  const [gamePlans, setGamePlans] = useState<GamePlan[]>([]);
  const [loadingGamePlan, setLoadingGamePlan] = useState(true);
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [pendingSubmission, setPendingSubmission] = useState<GameSubmission | null>(null);
  const [submissions, setSubmissions] = useState<GameSubmission[]>([]);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [selectedGamePlan, setSelectedGamePlan] = useState<GamePlan | null>(null);
  const [gamePlanRequests, setGamePlanRequests] = useState<GamePlanRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [lastApprovedSubmission, setLastApprovedSubmission] = useState<GameSubmission | null>(null);
  const [canSubmit, setCanSubmit] = useState(true);
  const [timeUntilNextSubmit, setTimeUntilNextSubmit] = useState<string>('');
  const [countdownTimer, setCountdownTimer] = useState<string>('');

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
    if (userProfile?.role === 'admin') {
      router.push('/admin/dashboard');
    }
  }, [user, loading, router, userProfile]);

  useEffect(() => {
    if (user) {
      loadGamePlan();
      loadPendingSubmission();
      loadSubmissions();
      loadGamePlans();
      loadGamePlanRequests();
    }
  }, [user]);

  // Countdown timer effect
  useEffect(() => {
    if (!canSubmit && lastApprovedSubmission) {
      const updateCountdown = () => {
        const lastApprovedTime = lastApprovedSubmission.reviewedAt?.toDate() || lastApprovedSubmission.submittedAt.toDate();
        const now = new Date();
        const diffMs = now.getTime() - lastApprovedTime.getTime();
        const hoursRemaining = 24 - (diffMs / (1000 * 60 * 60));
        
        if (hoursRemaining > 0) {
          const hours = Math.floor(hoursRemaining);
          const minutes = Math.floor((hoursRemaining - hours) * 60);
          const seconds = Math.floor(((hoursRemaining - hours) * 60 - minutes) * 60);
          
          setCountdownTimer(`${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
        } else {
          setCanSubmit(true);
          setCountdownTimer('');
        }
      };

      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);

      return () => clearInterval(interval);
    }
  }, [canSubmit, lastApprovedSubmission]);

  const loadGamePlan = async () => {
    if (!userProfile?.gamePlanId) {
      setLoadingGamePlan(false);
      return;
    }

    try {
      const plan = await getGamePlanById(userProfile.gamePlanId);
      setGamePlan(plan);
    } catch (error) {
      console.error('Error loading game plan:', error);
    } finally {
      setLoadingGamePlan(false);
    }
  };

  const loadPendingSubmission = async () => {
    if (!user) return;
    try {
      const pending = await getUserPendingSubmission(user.uid);
      setPendingSubmission(pending);
    } catch (error) {
      console.error('Error loading pending submission:', error);
    }
  };

  const loadSubmissions = async () => {
    if (!user) return;
    try {
      const userSubmissions = await getUserGameSubmissions(user.uid);
      setSubmissions(userSubmissions);
      
      // Find the last approved submission
      const approvedSubmissions = userSubmissions.filter(s => s.status === 'approved');
      if (approvedSubmissions.length > 0) {
        const lastApproved = approvedSubmissions[0]; // Already sorted by date desc
        setLastApprovedSubmission(lastApproved);
        
        // Check if 24 hours have passed since last approval
        const lastApprovedTime = lastApproved.reviewedAt?.toDate() || lastApproved.submittedAt.toDate();
        const now = new Date();
        const hoursSinceLastApproval = (now.getTime() - lastApprovedTime.getTime()) / (1000 * 60 * 60);
        
        if (hoursSinceLastApproval < 24) {
          setCanSubmit(false);
          const hoursRemaining = Math.ceil(24 - hoursSinceLastApproval);
          setTimeUntilNextSubmit(`${hoursRemaining} hour${hoursRemaining > 1 ? 's' : ''}`);
        } else {
          setCanSubmit(true);
        }
      }
    } catch (error) {
      console.error('Error loading submissions:', error);
    }
  };

  const loadGamePlans = async () => {
    try {
      const plans = await getGamePlans();
      setGamePlans(plans);
    } catch (error) {
      console.error('Error loading game plans:', error);
    }
  };

  const loadGamePlanRequests = async () => {
    if (!user) return;
    try {
      const requests = await getUserGamePlanRequests(user.uid);
      setGamePlanRequests(requests);
    } catch (error) {
      console.error('Error loading game plan requests:', error);
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setScreenshotFile(file);
      
      // Create preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmitScreenshot = async () => {
    if (!screenshotFile || !gamePlan || !user || !userProfile) return;

    setSubmitting(true);
    try {
      await submitGameScreenshot(
        user.uid,
        userProfile.displayName || userProfile.email,
        userProfile.email,
        gamePlan.id,
        gamePlan.title,
        screenshotFile,
        gamePlan.rewardAmount
      );

      // Reload data
      await loadPendingSubmission();
      await loadSubmissions();
      await refreshUserProfile();

      // Reset form
      setScreenshotFile(null);
      setPreviewUrl('');
      
      alert('Screenshot submitted successfully! Please wait for admin approval.');
    } catch (error) {
      console.error('Error submitting screenshot:', error);
      alert('Failed to submit screenshot. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePurchaseGamePlan = (plan: GamePlan) => {
    setSelectedGamePlan(plan);
    setShowPurchaseDialog(true);
  };

  const handlePurchaseSuccess = () => {
    loadGamePlanRequests();
    loadGamePlan();
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleString();
  };

  const getTimeAgo = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hr${diffHours > 1 ? 's' : ''} ago`;
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const getLastApprovedTime = () => {
    if (!lastApprovedSubmission) return null;
    return getTimeAgo(lastApprovedSubmission.reviewedAt || lastApprovedSubmission.submittedAt);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      case 'pending':
        return 'warning';
      default:
        return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved':
        return <CheckCircle />;
      case 'rejected':
        return <Cancel />;
      case 'pending':
        return <HourglassEmpty />;
      default:
        return undefined;
    }
  };

  if (loading || loadingGamePlan || loadingRequests) {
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

  // Check if user has a pending game plan request
  const pendingRequest = gamePlanRequests.find(r => r.status === 'pending');

  if (!user) {
    return null;
  }

  return (
    <UserBlockWrapper>
      <PlanWrapper>
        <PageLayout 
          title="Game Portal"       
          containerSx={{ 
            alignItems: 'flex-start', 
            justifyContent: 'flex-start',
            py: 6,
          }}
        >
          <Box sx={{ width: '100%' }}>
            {pendingRequest ? (
              <PendingGamePlanRequest request={pendingRequest} />
            ) : !gamePlan ? (
              <Card>
                <CardContent>
                  <Box sx={{ textAlign: 'center', py: 4 }}>
                    <SportsEsports sx={{ fontSize: 80, color: 'primary.main', mb: 2 }} />
                    <Typography variant="h5" gutterBottom>
                      No Game Plan Active
                    </Typography>
                    <Typography variant="body1" color="text.secondary" paragraph>
                      Subscribe to a game plan to start playing and earning rewards!
                    </Typography>
                    
                    {gamePlans.length > 0 ? (
                      <Box sx={{ mt: 3 }}>
                        <Typography variant="h6" gutterBottom>
                          Available Game Plans
                        </Typography>
                        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 2, mt: 2 }}>
                          {gamePlans.map((plan) => (
                            <Card key={plan.id}>
                              <CardContent>
                                <Typography variant="h6">{plan.title}</Typography>
                                <Typography variant="body2" color="text.secondary" paragraph>
                                  {plan.description}
                                </Typography>
                                <Typography variant="h6" color="primary.main">
                                  Rs. {plan.price.toLocaleString()}
                                </Typography>
                                <Typography variant="body2" color="success.main">
                                  Reward: Rs. {plan.rewardAmount}/screenshot
                                </Typography>
                                <Button
                                  variant="contained"
                                  fullWidth
                                  sx={{ mt: 2 }}
                                  onClick={() => handlePurchaseGamePlan(plan)}
                                >
                                  Purchase Now
                                </Button>
                              </CardContent>
                            </Card>
                          ))}
                        </Box>
                      </Box>
                    ) : (
                      <Button
                        variant="contained"
                        size="large"
                        onClick={() => setShowPurchaseDialog(true)}
                        sx={{ mt: 2 }}
                      >
                        View Game Plans
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Game Plan Info */}
                <Card sx={{ mb: 3 }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      <SportsEsports sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                      <Box>
                        <Typography variant="h5">{gamePlan.title}</Typography>
                        <Typography variant="body2" color="text.secondary">
                          {gamePlan.description}
                        </Typography>
                      </Box>
                    </Box>
                    <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                      <Chip label={`Reward: Rs. ${gamePlan.rewardAmount}`} color="success" />
                      <Chip label="Active Plan" color="primary" />
                    </Box>
                  </CardContent>
                </Card>

                {/* Action Buttons */}
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3, mb: 3 }}>
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Play Game
                      </Typography>
                      <Typography variant="body2" color="text.secondary" paragraph>
                        Click the button below to play the game
                      </Typography>
                      <Button
                        variant="contained"
                        startIcon={<PlayArrow />}
                        onClick={() => window.open(gamePlan.gameUrl, '_blank')}
                        fullWidth
                      >
                        Play Now
                      </Button>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Submit Screenshot
                      </Typography>
                      <Typography variant="body2" color="text.secondary" paragraph>
                        Upload a screenshot of your gameplay to earn rewards
                      </Typography>
                      
                      {lastApprovedSubmission && (
                        <Alert severity="info" sx={{ mb: 2 }}>
                          <Typography variant="body2">
                            <strong>Last approved:</strong> {getLastApprovedTime()}
                          </Typography>
                        </Alert>
                      )}
                      
                      {pendingSubmission ? (
                        <Alert severity="warning">
                          You have a pending submission. Please wait for admin approval.
                        </Alert>
                      ) : !canSubmit ? (
                        <Alert severity="warning" sx={{ mb: 2 }}>
                          <Typography variant="body2" gutterBottom>
                            You can only submit one screenshot per day. Please wait before submitting again.
                          </Typography>
                          {countdownTimer && (
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                              <Typography variant="h6" color="error.main">
                                {countdownTimer}
                              </Typography>
                              <Typography variant="body2" color="text.secondary">
                                remaining
                              </Typography>
                            </Box>
                          )}
                        </Alert>
                      ) : (
                        <>
                          <input
                            accept="image/*"
                            style={{ display: 'none' }}
                            id="screenshot-upload"
                            type="file"
                            onChange={handleFileChange}
                          />
                          <label htmlFor="screenshot-upload">
                            <Button
                              variant="outlined"
                              component="span"
                              startIcon={<CloudUpload />}
                              fullWidth
                              sx={{ mb: 2 }}
                            >
                              {screenshotFile ? 'Change File' : 'Select Screenshot'}
                            </Button>
                          </label>
                          {previewUrl && (
                            <Box sx={{ mb: 2 }}>
                              <img
                                src={previewUrl}
                                alt="Preview"
                                style={{ width: '100%', maxHeight: 200, objectFit: 'contain', borderRadius: 8 }}
                              />
                            </Box>
                          )}
                          <Button
                            variant="contained"
                            color="primary"
                            onClick={handleSubmitScreenshot}
                            disabled={!screenshotFile || submitting || !canSubmit}
                            fullWidth
                          >
                            {submitting ? 'Submitting...' : 'Submit Screenshot'}
                          </Button>
                        </>
                      )}
                    </CardContent>
                  </Card>
                </Box>

                {/* Submission History */}
                {submissions.length > 0 && (
                  <Card>
                    <CardContent>
                      <Typography variant="h6" gutterBottom>
                        Submission History
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {submissions.map((submission) => (
                          <Paper key={submission.id} sx={{ p: 2 }}>
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                              <Typography variant="subtitle1">{submission.gamePlanTitle}</Typography>
                              <Chip
                                icon={getStatusIcon(submission.status)}
                                label={submission.status.toUpperCase()}
                                color={getStatusColor(submission.status) as any}
                                size="small"
                              />
                            </Box>
                            <Typography variant="body2" color="text.secondary">
                              Submitted: {formatDate(submission.submittedAt)} ({getTimeAgo(submission.submittedAt)})
                            </Typography>
                            {submission.reviewedAt && (
                              <Typography variant="body2" color="text.secondary">
                                Reviewed: {formatDate(submission.reviewedAt)} ({getTimeAgo(submission.reviewedAt)})
                              </Typography>
                            )}
                            {submission.status === 'approved' && (
                              <Typography variant="body2" color="success.main">
                                Reward: Rs. {submission.rewardAmount}
                              </Typography>
                            )}
                            {submission.status === 'rejected' && submission.rejectionReason && (
                              <Alert severity="error" sx={{ mt: 1 }}>
                                {submission.rejectionReason}
                              </Alert>
                            )}
                          </Paper>
                        ))}
                      </Box>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </Box>

          {/* Purchase Dialog */}
          {selectedGamePlan && (
            <PurchaseGamePlanForm
              open={showPurchaseDialog}
              onClose={() => {
                setShowPurchaseDialog(false);
                setSelectedGamePlan(null);
              }}
              gamePlan={selectedGamePlan}
              onSuccess={handlePurchaseSuccess}
            />
          )}
        </PageLayout>
      </PlanWrapper>
    </UserBlockWrapper>
  );
}

