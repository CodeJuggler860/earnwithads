'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  InputAdornment,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  CircularProgress,
  Tooltip,
  Snackbar,
  Avatar,
  Grid,
} from '@mui/material';
import {
  ContentCopy,
  Share,
  Search,
  Person,
  Email,
  Star,
  TrendingUp,
  CheckCircle,
  Info,
  Visibility,
  WhatsApp,
  Facebook,
  Twitter,
  LinkedIn,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { 
  getUserProfile, 
  getPlanById,
  findUsersByParentId,
  assignReferralCodeToUser,
} from '@/lib/firebase-utils';
import { UserProfile } from '@/lib/firebase-utils';
import { Plan } from '@/data/plans';

interface ReferredUser {
  userProfile: UserProfile;
  plan?: Plan | null;
}

export default function ReferralPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [referredUsers, setReferredUsers] = useState<ReferredUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedUser, setSelectedUser] = useState<ReferredUser | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planLoading, setPlanLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [userReferralCode, setUserReferralCode] = useState<string>('');

  // Check authentication
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
  }, [user, loading, router]);

  // Load user's referral code
  useEffect(() => {
    if (userProfile) {
      if (userProfile.referralCode) {
        setUserReferralCode(userProfile.referralCode);
      } else {
        // Generate referral code if user doesn't have one
        generateUserReferralCode();
      }
    }
  }, [userProfile]);

  const generateUserReferralCode = async () => {
    if (!user?.uid) return;
    
    try {
      const referralCode = await assignReferralCodeToUser(user.uid);
      setUserReferralCode(referralCode);
    } catch (error) {
      console.error('Error generating referral code:', error);
    }
  };

  // Load referred users
  useEffect(() => {
    if (user?.uid) {
      loadReferredUsers();
    }
  }, [user?.uid]);

  const loadReferredUsers = async () => {
    if (!user?.uid) return;
    
    setLoadingUsers(true);
    try {
      const users = await findUsersByParentId(user.uid);
      const referredUsersData: ReferredUser[] = [];
      
      for (const userProfile of users) {
        referredUsersData.push({
          userProfile,
          plan: null, // Don't load plan details upfront
        });
      }
      
      setReferredUsers(referredUsersData);
    } catch (error) {
      console.error('Error loading referred users:', error);
    } finally {
      setLoadingUsers(false);
    }
  };

  const copyReferralCode = async () => {
    if (!userReferralCode) return;
    
    try {
      await navigator.clipboard.writeText(userReferralCode);
      setSnackbarMessage('Referral code copied to clipboard!');
      setSnackbarOpen(true);
    } catch (error) {
      console.error('Failed to copy referral code:', error);
      setSnackbarMessage('Failed to copy referral code');
      setSnackbarOpen(true);
    }
  };

  const shareReferralCode = () => {
    setShareModalOpen(true);
  };

  const handleShare = (platform: string) => {
    if (!userReferralCode) return;
    
    const shareText = `Join Earn with Ads using my referral code: ${userReferralCode}. Start earning money by watching ads!`;
    const shareUrl = `${window.location.origin}/auth?code=${userReferralCode}`;
    
    let shareLink = '';
    
    switch (platform) {
      case 'whatsapp':
        shareLink = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
        break;
      case 'facebook':
        shareLink = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
        break;
      case 'twitter':
        shareLink = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
        break;
      case 'linkedin':
        shareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
        break;
      default:
        return;
    }
    
    window.open(shareLink, '_blank');
    setShareModalOpen(false);
  };

  const handleViewPlan = async (referredUser: ReferredUser) => {
    setSelectedUser(referredUser);
    setPlanModalOpen(true);
    
    // Always fetch plan details on demand
    if (referredUser.userProfile.planId) {
      setPlanLoading(true);
      try {
        const plan = await getPlanById(referredUser.userProfile.planId);
        setSelectedPlan(plan);
        
        // Update the referred user with plan details for future use
        setReferredUsers(prev => 
          prev.map(user => 
            user.userProfile.uid === referredUser.userProfile.uid 
              ? { ...user, plan }
              : user
          )
        );
      } catch (error) {
        console.error('Error loading plan:', error);
        setSelectedPlan(null);
      } finally {
        setPlanLoading(false);
      }
    } else {
      setSelectedPlan(null);
    }
  };

  const getPlanColor = (planTitle: string) => {
    if (planTitle.toLowerCase().includes('basic')) return 'primary';
    if (planTitle.toLowerCase().includes('premium')) return 'success';
    if (planTitle.toLowerCase().includes('pro')) return 'warning';
    return 'info';
  };

  const getPlanIcon = (planTitle: string) => {
    if (planTitle.toLowerCase().includes('basic')) return <Star />;
    if (planTitle.toLowerCase().includes('premium')) return <TrendingUp />;
    if (planTitle.toLowerCase().includes('pro')) return <CheckCircle />;
    return <Info />;
  };

  // Filter referred users based on search
  const filteredUsers = referredUsers.filter((referredUser) => {
    const matchesSearch = searchQuery === '' || 
      referredUser.userProfile.displayName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referredUser.userProfile.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      referredUser.plan?.title.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesSearch;
  });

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
    <PageLayout 
      title="Referral Program"
    
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        {/* Header */}
        <Box sx={{ mb: 6 }}>
          <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
            Referral Program
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Share your referral code and earn money when friends join and buy plans
          </Typography>
        </Box>

        {/* Referral Code Card */}
        <Card sx={{ mb: 4, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white' }}>
          <CardContent sx={{ p: 4 }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 3 }}>
              Your Referral Code
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <TextField
                fullWidth
                value={userReferralCode}
                InputProps={{
                  readOnly: true,
                  style: { 
                    fontSize: '1.5rem', 
                    fontWeight: 'bold',
                    color: 'white',
                    backgroundColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: 2,
                  },
                  endAdornment: (
                    <InputAdornment position="end">
                      <Tooltip title="Copy Referral Code">
                        <IconButton 
                          onClick={copyReferralCode}
                          sx={{ color: 'white' }}
                        >
                          <ContentCopy />
                        </IconButton>
                      </Tooltip>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  '& .MuiOutlinedInput-root': {
                    '& fieldset': {
                      borderColor: 'rgba(255, 255, 255, 0.3)',
                    },
                    '&:hover fieldset': {
                      borderColor: 'rgba(255, 255, 255, 0.5)',
                    },
                  },
                }}
              />
            </Box>

            <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
              <Button
                variant="contained"
                startIcon={<Share />}
                onClick={shareReferralCode}
                sx={{ 
                  background: 'rgba(255, 255, 255, 0.2)',
                  color: 'white',
                  '&:hover': {
                    background: 'rgba(255, 255, 255, 0.3)',
                  },
                }}
              >
                Share Code
              </Button>
              
              <Button
                variant="outlined"
                startIcon={<ContentCopy />}
                onClick={copyReferralCode}
                sx={{ 
                  borderColor: 'rgba(255, 255, 255, 0.5)',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'white',
                    background: 'rgba(255, 255, 255, 0.1)',
                  },
                }}
              >
                Copy Code
              </Button>
            </Box>

            <Typography variant="body2" sx={{ mt: 2, opacity: 0.9 }}>
              Share this code with friends. When they sign up using your code and purchase a plan, you'll earn referral bonuses!
            </Typography>
          </CardContent>
        </Card>

        {/* Referred Users Table */}
        <Card>
          <CardContent sx={{ p: 3 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Referred Users ({filteredUsers.length})
              </Typography>
              
              <TextField
                placeholder="Search by name, email, or plan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: <Search />,
                }}
                sx={{ minWidth: 300 }}
              />
            </Box>

            {loadingUsers ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                <CircularProgress />
              </Box>
            ) : (
              <TableContainer component={Paper} sx={{ boxShadow: 'none' }}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell>Email</TableCell>
                      <TableCell>Joined</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={4} sx={{ textAlign: 'center', py: 4 }}>
                          <Typography variant="body1" color="text.secondary">
                            {searchQuery ? 'No users match your search' : 'No referred users yet. Share your referral code to start earning!'}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((referredUser) => (
                        <TableRow key={referredUser.userProfile.uid}>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                              <Avatar sx={{ width: 40, height: 40 }}>
                                <Person />
                              </Avatar>
                              <Box>
                                <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                                  {referredUser.userProfile.displayName || 'User'}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {referredUser.userProfile.newUser ? 'New User' : 'Active User'}
                                </Typography>
                              </Box>
                            </Box>
                          </TableCell>
                          
                          <TableCell>
                            <Typography variant="body2">
                              {referredUser.userProfile.email}
                            </Typography>
                          </TableCell>
                          
                          <TableCell>
                            <Typography variant="body2">
                              {referredUser.userProfile.createdAt ? 
                                new Date(referredUser.userProfile.createdAt.toDate()).toLocaleDateString() : 
                                'N/A'
                              }
                            </Typography>
                          </TableCell>
                          
                          <TableCell>
                            <Tooltip title="View User Details">
                              <IconButton
                                size="small"
                                onClick={() => handleViewPlan(referredUser)}
                              >
                                <Visibility />
                              </IconButton>
                            </Tooltip>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </CardContent>
        </Card>
      </Box>

      {/* Share Modal */}
      <Dialog open={shareModalOpen} onClose={() => setShareModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Share Your Referral Code</DialogTitle>
        <DialogContent>
          <Typography variant="body1" sx={{ mb: 3 }}>
            Share your referral code on social media to earn more money!
          </Typography>
          
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 2 }}>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<WhatsApp />}
              onClick={() => handleShare('whatsapp')}
              sx={{ color: '#25D366', borderColor: '#25D366' }}
            >
              WhatsApp
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<Facebook />}
              onClick={() => handleShare('facebook')}
              sx={{ color: '#1877F2', borderColor: '#1877F2' }}
            >
              Facebook
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<Twitter />}
              onClick={() => handleShare('twitter')}
              sx={{ color: '#1DA1F2', borderColor: '#1DA1F2' }}
            >
              Twitter
            </Button>
            <Button
              fullWidth
              variant="outlined"
              startIcon={<LinkedIn />}
              onClick={() => handleShare('linkedin')}
              sx={{ color: '#0A66C2', borderColor: '#0A66C2' }}
            >
              LinkedIn
            </Button>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setShareModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* User Details Modal */}
      <Dialog open={planModalOpen} onClose={() => setPlanModalOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>
          User Details - {selectedUser?.userProfile.displayName || 'User'}
        </DialogTitle>
        <DialogContent>
          {planLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : (
            <Box>
              {/* User Information */}
              <Box sx={{ mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                  User Information
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2 }}>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Name</Typography>
                    <Typography variant="body1">
                      {selectedUser?.userProfile.displayName || 'Not set'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Email</Typography>
                    <Typography variant="body1">
                      {selectedUser?.userProfile.email}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Country</Typography>
                    <Typography variant="body1">
                      {selectedUser?.userProfile.country || 'Not specified'}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Joined</Typography>
                    <Typography variant="body1">
                      {selectedUser?.userProfile.createdAt ? 
                        new Date(selectedUser.userProfile.createdAt.toDate()).toLocaleDateString() : 
                        'N/A'
                      }
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="body2" color="text.secondary">Status</Typography>
                    <Chip
                      label={selectedUser?.userProfile.newUser ? 'New User' : 'Has Plan'}
                      size="small"
                      color={selectedUser?.userProfile.newUser ? 'warning' : 'success'}
                    />
                  </Box>
                </Box>
              </Box>

              {/* Plan Information */}
              {selectedPlan ? (
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                    Plan Information
                  </Typography>
                  <Card sx={{ 
                    background: `linear-gradient(135deg, ${
                      getPlanColor(selectedPlan.title) === 'primary' ? '#3b82f6' : 
                      getPlanColor(selectedPlan.title) === 'success' ? '#10b981' : '#f59e0b'
                    } 0%, ${
                      getPlanColor(selectedPlan.title) === 'primary' ? '#8b5cf6' : 
                      getPlanColor(selectedPlan.title) === 'success' ? '#059669' : '#d97706'
                    } 100%)`,
                    color: 'white',
                    mb: 3,
                  }}>
                    <CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                        <Avatar sx={{ 
                          background: 'rgba(255, 255, 255, 0.2)', 
                          width: 48, 
                          height: 48 
                        }}>
                          {getPlanIcon(selectedPlan.title)}
                        </Avatar>
                        <Box>
                          <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                            {selectedPlan.title}
                          </Typography>
                          <Typography variant="body2" sx={{ opacity: 0.9 }}>
                            {selectedPlan.description}
                          </Typography>
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 2 }}>
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.8 }}>Ad Earnings</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                            Rs. {selectedPlan.adsEarning}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.8 }}>Direct Referral</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                            Rs. {selectedPlan.refEarning}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.8 }}>Indirect Levels</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                            {selectedPlan.indirectEarningLevels}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="body2" sx={{ opacity: 0.8 }}>Plan Price</Typography>
                          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                            Rs. {selectedPlan.price.toLocaleString()}
                          </Typography>
                        </Box>
                      </Box>

                  {selectedPlan.features && selectedPlan.features.length > 0 && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="body2" sx={{ opacity: 0.8, mb: 1 }}>
                        Plan Features:
                      </Typography>
                      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                        {selectedPlan.features.map((feature, index) => (
                          <Box key={index} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CheckCircle sx={{ fontSize: 16, color: 'white' }} />
                            <Typography variant="body2" sx={{ color: 'white' }}>
                              {feature}
                            </Typography>
                          </Box>
                        ))}
                      </Box>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Box>
          ) : (
            <Typography color="text.secondary">No plan details available.</Typography>
          )}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPlanModalOpen(false)}>Close</Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for copy notifications */}
      <Snackbar
        open={snackbarOpen}
        autoHideDuration={3000}
        onClose={() => setSnackbarOpen(false)}
        message={snackbarMessage}
      />
    </PageLayout>
  );
}
