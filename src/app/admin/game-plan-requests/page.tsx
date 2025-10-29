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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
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
  getGamePlanRequests,
  updateGamePlanRequestStatus,
  getUserProfile,
} from '@/lib/firebase-utils';
import { GamePlanRequest } from '@/data/gamePlanRequests';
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
      id={`game-plan-request-tabpanel-${index}`}
      aria-labelledby={`game-plan-request-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function GamePlanRequestsPage() {
  const { user, userProfile, loading } = useFirebase();
  const router = useRouter();
  const [tabValue, setTabValue] = useState(0);
  const [pendingRequests, setPendingRequests] = useState<GamePlanRequest[]>([]);
  const [approvedRequests, setApprovedRequests] = useState<GamePlanRequest[]>([]);
  const [rejectedRequests, setRejectedRequests] = useState<GamePlanRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<GamePlanRequest | null>(null);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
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
      loadRequests();
    }
  }, [user]);

  const loadRequests = async () => {
    try {
      const allRequests = await getGamePlanRequests();
      setPendingRequests(allRequests.filter(r => r.status === 'pending'));
      setApprovedRequests(allRequests.filter(r => r.status === 'approved'));
      setRejectedRequests(allRequests.filter(r => r.status === 'rejected'));
    } catch (error) {
      console.error('Error loading game plan requests:', error);
    } finally {
      setLoadingRequests(false);
    }
  };

  const handleApprove = async (request: GamePlanRequest) => {
    if (!userProfile) return;

    if (!confirm(`Approve game plan request from ${request.userName}?`)) {
      return;
    }

    setProcessing(true);
    try {
      await updateGamePlanRequestStatus(
        request.id,
        'approved',
        user.uid,
        userProfile.displayName || userProfile.email,
        adminNotes
      );
      await loadRequests();
      setShowViewDialog(false);
      setAdminNotes('');
      alert('Game plan request approved successfully!');
    } catch (error) {
      console.error('Error approving game plan request:', error);
      alert('Failed to approve game plan request. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !userProfile || !adminNotes.trim()) {
      alert('Please provide a rejection reason');
      return;
    }

    setProcessing(true);
    try {
      await updateGamePlanRequestStatus(
        selectedRequest.id,
        'rejected',
        user.uid,
        userProfile.displayName || userProfile.email,
        adminNotes
      );
      await loadRequests();
      setShowRejectDialog(false);
      setAdminNotes('');
      setSelectedRequest(null);
      alert('Game plan request rejected successfully!');
    } catch (error) {
      console.error('Error rejecting game plan request:', error);
      alert('Failed to reject game plan request. Please try again.');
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

  const formatDate = (date: Date) => {
    return date.toLocaleString();
  };

  const renderRequestCard = (request: GamePlanRequest) => (
    <Card key={request.id} sx={{ mb: 2 }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box>
            <Typography variant="h6">{request.userName}</Typography>
            <Typography variant="body2" color="text.secondary">{request.userEmail}</Typography>
            <Typography variant="body2" color="text.secondary">{request.gamePlanTitle}</Typography>
          </Box>
          <Chip
            label={request.status.toUpperCase()}
            color={
              request.status === 'approved' ? 'success' :
              request.status === 'rejected' ? 'error' : 'warning'
            }
            size="small"
          />
        </Box>

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Amount:</Typography>
            <Typography variant="body2" fontWeight="bold">Rs. {request.gamePlanPrice.toLocaleString()}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Payment Method:</Typography>
            <Typography variant="body2">{request.paymentMethodTitle}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Account Title:</Typography>
            <Typography variant="body2">{request.accountTitle}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Account Number:</Typography>
            <Typography variant="body2" fontFamily="monospace">{request.accountNumber}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Transaction ID:</Typography>
            <Typography variant="body2" fontFamily="monospace">{request.transactionId}</Typography>
          </Box>
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Typography variant="body2" color="text.secondary">Submitted:</Typography>
            <Typography variant="body2">{formatDate(request.createdAt)}</Typography>
          </Box>
        </Box>

        {request.screenshotUrl && (
          <Box sx={{ mb: 2 }}>
            <img
              src={request.screenshotUrl}
              alt="Payment Screenshot"
              style={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 8 }}
            />
          </Box>
        )}

        {request.adminNotes && (
          <Alert severity={request.status === 'rejected' ? 'error' : 'info'} sx={{ mb: 2 }}>
            <Typography variant="body2"><strong>Admin Notes:</strong> {request.adminNotes}</Typography>
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 1 }}>
          {request.status === 'pending' && (
            <>
              <Button
                variant="contained"
                color="success"
                startIcon={<CheckCircle />}
                onClick={() => {
                  setSelectedRequest(request);
                  setShowViewDialog(true);
                }}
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
                  setSelectedRequest(request);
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
            onClick={() => handleViewUser(request.userId)}
          >
            View User
          </Button>
        </Box>
      </CardContent>
    </Card>
  );

  if (loading || loadingRequests) {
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
      title="Game Plan Requests"       
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        <Paper sx={{ mb: 3 }}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)} variant="fullWidth">
            <Tab label={`Pending (${pendingRequests.length})`} />
            <Tab label={`Approved (${approvedRequests.length})`} />
            <Tab label={`Rejected (${rejectedRequests.length})`} />
          </Tabs>
        </Paper>

        <TabPanel value={tabValue} index={0}>
          {pendingRequests.length === 0 ? (
            <Alert severity="info">No pending game plan requests</Alert>
          ) : (
            pendingRequests.map(renderRequestCard)
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          {approvedRequests.length === 0 ? (
            <Alert severity="info">No approved game plan requests</Alert>
          ) : (
            approvedRequests.map(renderRequestCard)
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          {rejectedRequests.length === 0 ? (
            <Alert severity="info">No rejected game plan requests</Alert>
          ) : (
            rejectedRequests.map(renderRequestCard)
          )}
        </TabPanel>

        {/* Approve Dialog */}
        <Dialog open={showViewDialog} onClose={() => setShowViewDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Approve Game Plan Request
              <IconButton onClick={() => setShowViewDialog(false)} size="small">
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            {selectedRequest && (
              <>
                <Alert severity="warning" sx={{ mb: 2 }}>
                  Are you sure you want to approve this game plan request?
                </Alert>
                <TextField
                  label="Admin Notes (Optional)"
                  value={adminNotes}
                  onChange={(e) => setAdminNotes(e.target.value)}
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Add any notes for the user..."
                />
              </>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowViewDialog(false)}>Cancel</Button>
            <Button
              onClick={() => selectedRequest && handleApprove(selectedRequest)}
              variant="contained"
              color="success"
              disabled={processing}
            >
              {processing ? 'Approving...' : 'Approve'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Reject Dialog */}
        <Dialog open={showRejectDialog} onClose={() => setShowRejectDialog(false)} maxWidth="sm" fullWidth>
          <DialogTitle>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              Reject Game Plan Request
              <IconButton onClick={() => setShowRejectDialog(false)} size="small">
                <Close />
              </IconButton>
            </Box>
          </DialogTitle>
          <DialogContent>
            <Alert severity="warning" sx={{ mb: 2 }}>
              Are you sure you want to reject this game plan request?
            </Alert>
            <TextField
              label="Rejection Reason"
              value={adminNotes}
              onChange={(e) => setAdminNotes(e.target.value)}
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
              disabled={processing || !adminNotes.trim()}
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

