'use client';

import { useFirebase } from '@/contexts/FirebaseContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  CircularProgress,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Alert,
  Chip,
  TextField,
  Tabs,
  Tab,
  Paper,
  Grid,
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Visibility,
  Close,
  Person,
} from '@mui/icons-material';
import {
  PageLayout,
  ViewUserPopup,
} from '@/components';
import {
  getGameSubmissions,
  approveGameSubmission,
  rejectGameSubmission,
  getUserProfile,
} from '@/lib/firebase-utils';
import { GameSubmission } from '@/data/gameSubmissions';
import { UserProfile } from '@/lib/firebase-utils';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props;
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`submission-tabpanel-${index}`}
      aria-labelledby={`submission-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function GameSubmissionsPage() {
  const { user, userProfile, loading } = useFirebase();
  const router = useRouter();
  const [tabValue, setTabValue] = useState(0);
  const [pendingSubmissions, setPendingSubmissions] = useState<GameSubmission[]>([]);
  const [approvedSubmissions, setApprovedSubmissions] = useState<GameSubmission[]>([]);
  const [rejectedSubmissions, setRejectedSubmissions] = useState<GameSubmission[]>([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<GameSubmission | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [viewingUser, setViewingUser] = useState<UserProfile | null>(null);
  const [showUserPopup, setShowUserPopup] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
    if (userProfile?.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, loading, router, userProfile]);

  useEffect(() => {
    if (user) {
      loadSubmissions();
    }
  }, [user]);

  const loadSubmissions = async () => {
    try {
      const allSubmissions = await getGameSubmissions();
      setPendingSubmissions(allSubmissions.filter(s => s.status === 'pending'));
      setApprovedSubmissions(allSubmissions.filter(s => s.status === 'approved'));
      setRejectedSubmissions(allSubmissions.filter(s => s.status === 'rejected'));
    } catch (error) {
      console.error('Error loading submissions:', error);
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleApprove = async (submission: GameSubmission) => {
    if (!userProfile) return;

    if (!confirm(`Approve submission from ${submission.userName} and add Rs. ${submission.rewardAmount} to their balance?`)) {
      return;
    }

    setProcessing(true);
    try {
      await approveGameSubmission(
        submission.id,
        user.uid,
        userProfile.displayName || userProfile.email
      );
      await loadSubmissions();
      alert('Submission approved successfully!');
    } catch (error) {
      console.error('Error approving submission:', error);
      alert('Failed to approve submission. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedSubmission || !userProfile || !rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    setProcessing(true);
    try {
      await rejectGameSubmission(
        selectedSubmission.id,
        user.uid,
        userProfile.displayName || userProfile.email,
        rejectionReason
      );
      await loadSubmissions();
      setShowRejectDialog(false);
      setRejectionReason('');
      setSelectedSubmission(null);
      alert('Submission rejected successfully!');
    } catch (error) {
      console.error('Error rejecting submission:', error);
      alert('Failed to reject submission. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleViewUser = async (userId: string) => {
    try {
      const userData = await getUserProfile(userId);
      if (userData) {
        setViewingUser(userData);
        setShowUserPopup(true);
      }
    } catch (error) {
      console.error('Error loading user:', error);
    }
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

  const renderSubmissionCard = (submission: GameSubmission) => (
    <Card key={submission.id} sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box>
            <Typography variant="h6">{submission.userName}</Typography>
            <Typography variant="body2" color="text.secondary">{submission.userEmail}</Typography>
            <Typography variant="body2" color="text.secondary">{submission.gamePlanTitle}</Typography>
          </Box>
          <Chip
            label={submission.status.toUpperCase()}
            color={
              submission.status === 'approved' ? 'success' :
              submission.status === 'rejected' ? 'error' : 'warning'
            }
            size="small"
          />
        </Box>

        <Box sx={{ mb: 2 }}>
          <img
            src={submission.screenshotUrl}
            alt="Screenshot"
            style={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 8 }}
          />
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Submitted:</Typography>
            <Typography variant="body2">{formatDate(submission.submittedAt)}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Time Ago:</Typography>
            <Typography variant="body2">{getTimeAgo(submission.submittedAt)}</Typography>
          </Box>
          {submission.reviewedAt && (
            <>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Reviewed:</Typography>
                <Typography variant="body2">{formatDate(submission.reviewedAt)}</Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                <Typography variant="body2" color="text.secondary">Last Reviewed:</Typography>
                <Typography variant="body2">{getTimeAgo(submission.reviewedAt)}</Typography>
              </Box>
            </>
          )}
          {submission.reviewedBy && (
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="body2" color="text.secondary">Reviewed By:</Typography>
              <Typography variant="body2">{submission.reviewedBy}</Typography>
            </Box>
          )}
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Reward Amount:</Typography>
            <Typography variant="body2" fontWeight="bold" color="success.main">Rs. {submission.rewardAmount}</Typography>
          </Box>
        </Box>

        {submission.rejectionReason && (
          <Alert severity="error" sx={{ mb: 2 }}>
            <Typography variant="body2"><strong>Rejection Reason:</strong> {submission.rejectionReason}</Typography>
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 1 }}>
          {submission.status === 'pending' && (
            <>
              <Button
                variant="contained"
                color="success"
                startIcon={<CheckCircle />}
                onClick={() => handleApprove(submission)}
                disabled={processing}
                fullWidth
              >
                Approve
              </Button>
              <Button
                variant="outlined"
                color="error"
                startIcon={<Cancel />}
                onClick={() => {
                  setSelectedSubmission(submission);
                  setShowRejectDialog(true);
                }}
                disabled={processing}
                fullWidth
              >
                Reject
              </Button>
            </>
          )}
          <Button
            variant="outlined"
            startIcon={<Person />}
            onClick={() => handleViewUser(submission.userId)}
          >
            View User
          </Button>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading || loadingSubmissions) {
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

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  return (
    <PageLayout 
      title="Game Submissions"       
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        <Paper sx={{ mb: 3 }}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} variant="fullWidth">
            <Tab label={`Pending (${pendingSubmissions.length})`} />
            <Tab label={`Approved (${approvedSubmissions.length})`} />
            <Tab label={`Rejected (${rejectedSubmissions.length})`} />
          </Tabs>
        </Paper>

        <TabPanel value={tabValue} index={0}>
          {pendingSubmissions.length === 0 ? (
            <Alert severity="info">No pending submissions</Alert>
          ) : (
            pendingSubmissions.map(renderSubmissionCard)
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {approvedSubmissions.length === 0 ? (
            <Alert severity="info">No approved submissions</Alert>
          ) : (
            approvedSubmissions.map(renderSubmissionCard)
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {rejectedSubmissions.length === 0 ? (
            <Alert severity="info">No rejected submissions</Alert>
          ) : (
            rejectedSubmissions.map(renderSubmissionCard)
          )}
        </TabPanel>

        {/* Reject Dialog */}
        <Dialog open={showRejectDialog} onClose={() => setShowRejectDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Reject Submission
              <IconButton onClick={() => setShowRejectDialog(false)} size="small">
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              Are you sure you want to reject this submission?
            </Alert>
            <TextField
              label="Rejection Reason"
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              fullWidth
              multiline
              rows={4}
              required
              placeholder="Please provide a reason for rejection..."
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowRejectDialog(false)}>Cancel</Button>
            <Button
              onClick={handleReject}
              variant="contained"
              color="error"
              disabled={processing || !rejectionReason.trim()}
            >
              {processing ? 'Rejecting...' : 'Reject'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* View User Popup */}
        {viewingUser && (
          <ViewUserPopup
            open={showUserPopup}
            onClose={() => setShowUserPopup(false)}
            user={viewingUser}
            hideActions={true}
          />
        )}
      </Box>
    </PageLayout>
  );
}

