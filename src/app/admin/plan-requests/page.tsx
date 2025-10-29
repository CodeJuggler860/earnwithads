'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Tooltip,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  SelectChangeEvent,
  Stack,
  Divider,
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Visibility,
  AccountBalance,
  Payment,
  CreditCard,
  Search,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
} from '@/components';
import { PlanRequest } from '@/data/planRequests';
import { 
  getPlanRequests, 
  updatePlanRequestStatus,
  assignPlanToUser,
  handleReferralEarnings,
  getParentByUserId
} from '@/lib/firebase-utils';

export default function AdminPlanRequestsPage() {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  
  const [planRequests, setPlanRequests] = useState<PlanRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<PlanRequest | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [actionType, setActionType] = useState<'approve' | 'reject' | 'view'>('view');
  const [adminNotes, setAdminNotes] = useState('');
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [dataLoaded, setDataLoaded] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [parentInfo, setParentInfo] = useState<{id: string, email: string} | null>(null);
  const [parentLoading, setParentLoading] = useState(false);

  // Check admin access
  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/dashboard');
        return;
      }
    } else if (!user) {
      router.push('/');
      return;
    }
  }, [user, userProfile, router]);

  // Load plan requests data only once
  useEffect(() => {
    if (userProfile?.role === 'admin' && !dataLoaded) {
      loadPlanRequests('pending');
    }
  }, [userProfile, dataLoaded]);

  const loadPlanRequests = async (status: string) => {
    setLoading(true);
    setError('');
    try {
      const fetchedRequests = await getPlanRequests(status);
      setPlanRequests(fetchedRequests);
      setDataLoaded(true);
    } catch (error) {
      console.error('Error loading plan requests:', error);
      setError('Failed to load plan requests. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewRequest = async (request: PlanRequest) => {
    setSelectedRequest(request);
    setActionType('view');
    setAdminNotes(request.adminNotes || '');
    setParentInfo(null);
    setParentLoading(true);
    setDialogOpen(true);
    
    try {
      const parentData = await getParentByUserId(request.userId);
      if (parentData && parentData.parentId) {
        const parentUserData = await getParentByUserId(parentData.parentId);
        if (parentUserData) {
          setParentInfo({
            id: parentData.parentId,
            email: parentUserData.email || 'N/A'
          });
        }
      }
    } catch (error) {
      console.error('Error fetching parent information:', error);
    } finally {
      setParentLoading(false);
    }
  };

  const handleApproveRequest = (request: PlanRequest) => {
    setSelectedRequest(request);
    setActionType('approve');
    setAdminNotes('');
    setDialogOpen(true);
  };

  const handleRejectRequest = (request: PlanRequest) => {
    setSelectedRequest(request);
    setActionType('reject');
    setAdminNotes('');
    setDialogOpen(true);
  };

  const handleSubmitAction = async () => {
    if (!selectedRequest || !user) return;
    console.log(selectedRequest);
    setActionLoading(true);
    setError('');
    try {
      if (actionType === 'approve') {
        // Assign plan to user
        await assignPlanToUser(
          selectedRequest.userId, 
          selectedRequest.planId, 
          selectedRequest.planPrice / 100, 
          selectedRequest.transactionId,
          selectedRequest.planMinWithdrawalLimit || 100
        );
        
        // Handle referral earnings for parent chain (up to 5 levels)
        
        // Update plan request status
        await updatePlanRequestStatus(
          selectedRequest.id, 
          'approved', 
          user.uid, 
          adminNotes
        );
      } else if (actionType === 'reject') {
        // Update plan request status
        await updatePlanRequestStatus(
          selectedRequest.id, 
          'rejected', 
          user.uid, 
          adminNotes
        );
      }
      
      // Update local state instead of reloading all data
      setPlanRequests(prev => 
        prev.map(req => 
          req.id === selectedRequest.id 
            ? {
                ...req,
                status: actionType === 'approve' ? 'approved' : 'rejected',
                adminNotes: adminNotes || req.adminNotes,
                updatedAt: new Date(),
                ...(actionType === 'approve' 
                  ? { approvedAt: new Date(), approvedBy: user.uid }
                  : { rejectedAt: new Date(), rejectedBy: user.uid }
                )
              }
            : req
        )
      );
      
      setDialogOpen(false);
    } catch (error) {
      console.error('Error updating plan request:', error);
      setError('Failed to update plan request. Please try again.');
    } finally {
      setActionLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'warning';
      case 'approved':
        return 'success';
      case 'rejected':
        return 'error';
      default:
        return 'info';
    }
  };

  const getPaymentMethodIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return <AccountBalance color="primary" />;
      case 'easypaisa':
      case 'jazzcash':
        return <Payment color="success" />;
      default:
        return <CreditCard color="info" />;
    }
  };

  // Filter requests based on status and search
  const filteredRequests = planRequests.filter((request) => {
    const matchesSearch = searchQuery === '' || 
      request.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.planTitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.transactionId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      request.status.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || request.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const handleStatusFilterChange = (event: SelectChangeEvent) => {
    const newStatus = event.target.value;
    setStatusFilter(newStatus);
    loadPlanRequests(newStatus);
  };

  const getStatusCount = (status: string) => {
    return planRequests.filter(r => r.status === status).length;
  };

  // Mobile plan request card component
  const PlanRequestCard = ({ request }: { request: PlanRequest }) => (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
              {request.userName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {request.userEmail}
            </Typography>
          </Box>
          <Chip
            label={request.status}
            size="small"
            color={getStatusColor(request.status) as any}
          />
        </Box>
        
        <Stack spacing={2}>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Plan
            </Typography>
            <Typography variant="body1" sx={{ fontWeight: 'medium' }}>
              {request.planTitle}
            </Typography>
            <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main', mt: 0.5 }}>
              Rs. {request.planPrice.toLocaleString()}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Payment Method
            </Typography>
            <Box sx={{ display: 'flex', alignItems: 'center', mt: 0.5 }}>
              {getPaymentMethodIcon(request.paymentMethodTitle.toLowerCase())}
              <Typography variant="body2" sx={{ ml: 1 }}>
                {request.paymentMethodTitle}
              </Typography>
            </Box>
            <Typography variant="caption" color="text.secondary">
              {request.accountTitle} - {request.accountNumber}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Transaction ID
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace', mt: 0.5 }}>
              {request.transactionId}
            </Typography>
          </Box>

          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Requested Date
            </Typography>
            <Typography variant="body2">
              {request.createdAt.toLocaleDateString()}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {request.createdAt.toLocaleTimeString()}
            </Typography>
          </Box>

          <Divider />

          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
            <Tooltip title="View Details">
              <IconButton
                size="small"
                color="info"
                onClick={() => handleViewRequest(request)}
                disabled={actionLoading}
              >
                <Visibility />
              </IconButton>
            </Tooltip>
            
            {request.status === 'pending' && (
              <>
                <Tooltip title="Approve">
                  <IconButton
                    size="small"
                    color="success"
                    onClick={() => handleApproveRequest(request)}
                    disabled={actionLoading}
                  >
                    {actionLoading ? <CircularProgress size={16} /> : <CheckCircle />}
                  </IconButton>
                </Tooltip>
                
                <Tooltip title="Reject">
                  <IconButton
                    size="small"
                    color="error"
                    onClick={() => handleRejectRequest(request)}
                    disabled={actionLoading}
                  >
                    {actionLoading ? <CircularProgress size={16} /> : <Cancel />}
                  </IconButton>
                </Tooltip>
              </>
            )}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );

  // Show loading or redirect if not admin
  if (!user || userProfile?.role !== 'admin') {
    return (
      <PageLayout title="Admin Plan Requests">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 1, sm: 2, md: 3 } }}>
        {/* Header */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between', 
          alignItems: { xs: 'stretch', sm: 'center' }, 
          gap: 2,
          mb: { xs: 3, md: 6 } 
        }}>
          <Box>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2, fontSize: { xs: 'h4', sm: 'h3' } }}>
              Plan Requests
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ fontSize: { xs: 'body1', sm: 'h6' } }}>
              Review and manage user plan purchase requests
            </Typography>
          </Box>
        </Box>

        {/* Error Alert */}
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {/* Filters */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: { xs: 'column', sm: 'row' },
              gap: 2, 
              flexWrap: 'wrap' 
            }}>
              <TextField
                placeholder="Search by user name, email, plan, transaction ID, or status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                InputProps={{
                  startAdornment: (
                    <Search />
                  ),
                }}
                sx={{ flexGrow: 1, minWidth: { xs: '100%', sm: 300 } }}
              />
              
              <FormControl sx={{ minWidth: { xs: '100%', sm: 150 } }}>
                <InputLabel>Status Filter</InputLabel>
                <Select
                  value={statusFilter}
                  label="Status Filter"
                  onChange={handleStatusFilterChange}
                  disabled={loading}
                >
                  <MenuItem value="pending">Pending ({getStatusCount('pending')})</MenuItem>
                  <MenuItem value="approved">Approved ({getStatusCount('approved')})</MenuItem>
                  <MenuItem value="rejected">Rejected ({getStatusCount('rejected')})</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </CardContent>
        </Card>

        {/* Loading State */}
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '200px' }}>
            <CircularProgress size={60} />
          </Box>
        )}

        {/* Plan Requests */}
        {!loading && (
          <Card>
            <CardContent sx={{ p: { xs: 0, sm: 0 } }}>
              {filteredRequests.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    {searchQuery || statusFilter !== 'all' 
                      ? 'No requests match your filters' 
                      : 'No plan requests found'
                    }
                  </Typography>
                </Box>
              ) : (
                <>
                  {/* Mobile View - Cards */}
                  <Box sx={{ display: { xs: 'block', md: 'none' }, p: { xs: 2, sm: 3 } }}>
                    {filteredRequests.map((request) => (
                      <PlanRequestCard key={request.id} request={request} />
                    ))}
                  </Box>

                  {/* Desktop View - Table */}
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>User</TableCell>
                            <TableCell>Plan</TableCell>
                            <TableCell>Amount</TableCell>
                            <TableCell>Payment Method</TableCell>
                            <TableCell>Transaction ID</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Date</TableCell>
                            <TableCell>Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {filteredRequests.map((request) => (
                            <TableRow key={request.id}>
                              <TableCell>
                                <Box>
                                  <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                                    {request.userName}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary">
                                    {request.userEmail}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
                                  {request.planTitle}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                                  Rs. {request.planPrice.toLocaleString()}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                                  {getPaymentMethodIcon(request.paymentMethodTitle.toLowerCase())}
                                  <Typography variant="body2" sx={{ ml: 1 }}>
                                    {request.paymentMethodTitle}
                                  </Typography>
                                </Box>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                  {request.transactionId}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={request.status}
                                  size="small"
                                  color={getStatusColor(request.status) as any}
                                />
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {request.createdAt.toLocaleDateString()}
                                </Typography>
                                <Typography variant="caption" color="text.secondary">
                                  {request.createdAt.toLocaleTimeString()}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                  <Tooltip title="View Details">
                                    <IconButton
                                      size="small"
                                      color="info"
                                      onClick={() => handleViewRequest(request)}
                                      disabled={actionLoading}
                                    >
                                      <Visibility />
                                    </IconButton>
                                  </Tooltip>
                                  
                                  {request.status === 'pending' && (
                                    <>
                                      <Tooltip title="Approve">
                                        <IconButton
                                          size="small"
                                          color="success"
                                          onClick={() => handleApproveRequest(request)}
                                          disabled={actionLoading}
                                        >
                                          {actionLoading ? <CircularProgress size={16} /> : <CheckCircle />}
                                        </IconButton>
                                      </Tooltip>
                                      
                                      <Tooltip title="Reject">
                                        <IconButton
                                          size="small"
                                          color="error"
                                          onClick={() => handleRejectRequest(request)}
                                          disabled={actionLoading}
                                        >
                                          {actionLoading ? <CircularProgress size={16} /> : <Cancel />}
                                        </IconButton>
                                      </Tooltip>
                                    </>
                                  )}
                                </Box>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        )}

        {/* Action Dialog */}
        <Dialog 
          open={dialogOpen} 
          onClose={() => setDialogOpen(false)} 
          maxWidth="md" 
          fullWidth
          sx={{
            '& .MuiDialog-paper': {
              margin: { xs: 1, sm: 2 },
              width: { xs: 'calc(100% - 16px)', sm: 'auto' },
              maxWidth: { xs: '100%', sm: 'md' },
            }
          }}
        >
          <DialogTitle>
            {actionType === 'view' && 'Plan Request Details'}
            {actionType === 'approve' && 'Approve Plan Request'}
            {actionType === 'reject' && 'Reject Plan Request'}
          </DialogTitle>
          <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
            {actionLoading && (
              <Box sx={{ 
                position: 'absolute', 
                top: 0, 
                left: 0, 
                right: 0, 
                bottom: 0, 
                backgroundColor: 'rgba(255, 255, 255, 0.8)', 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                zIndex: 1 
              }}>
                <CircularProgress size={40} />
              </Box>
            )}
            {selectedRequest && (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, mt: 1 }}>
                <Box sx={{ 
                  display: 'grid', 
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, 
                  gap: 2 
                }}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">User</Typography>
                    <Typography variant="body1">{selectedRequest.userName}</Typography>
                    <Typography variant="body2" color="text.secondary">{selectedRequest.userEmail}</Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Plan</Typography>
                    <Typography variant="body1">{selectedRequest.planTitle}</Typography>
                    <Typography variant="body2" color="primary.main" sx={{ fontWeight: 'bold' }}>
                      Rs. {selectedRequest.planPrice.toLocaleString()}
                    </Typography>
                  </Box>
                </Box>

                <Box sx={{ 
                  display: 'grid', 
                  gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, 
                  gap: 2 
                }}>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Payment Method</Typography>
                    <Typography variant="body1">{selectedRequest.paymentMethodTitle}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {selectedRequest.accountTitle} - {selectedRequest.accountNumber}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Transaction ID</Typography>
                    <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                      {selectedRequest.transactionId}
                    </Typography>
                  </Box>
                </Box>

                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Status</Typography>
                  <Chip
                    label={selectedRequest.status}
                    color={getStatusColor(selectedRequest.status) as any}
                    sx={{ mt: 1 }}
                  />
                </Box>

                <Box>
                  <Typography variant="subtitle2" color="text.secondary">Parent Information</Typography>
                  {parentLoading ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', mt: 1 }}>
                      <CircularProgress size={16} sx={{ mr: 1 }} />
                      <Typography variant="body2">Loading parent information...</Typography>
                    </Box>
                  ) : parentInfo ? (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="body2">
                        <strong>Parent ID:</strong> {parentInfo.id}
                      </Typography>
                      <Typography variant="body2">
                        <strong>Parent Email:</strong> {parentInfo.email}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                      No parent/referrer found
                    </Typography>
                  )}
                </Box>

                {selectedRequest.screenshotUrl && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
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
                        src={selectedRequest.screenshotUrl} 
                        alt="Payment Screenshot"
                        style={{ 
                          width: '100%', 
                          height: 'auto', 
                          maxHeight: '400px',
                          objectFit: 'contain'
                        }}
                      />
                    </Box>
                  </Box>
                )}

                {(actionType === 'approve' || actionType === 'reject') && (
                  <TextField
                    fullWidth
                    label="Admin Notes (Optional)"
                    multiline
                    rows={3}
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder={actionType === 'approve' ? 'Add any notes for the user...' : 'Reason for rejection...'}
                  />
                )}

                {actionType === 'view' && selectedRequest.adminNotes && (
                  <Box>
                    <Typography variant="subtitle2" color="text.secondary">Admin Notes</Typography>
                    <Typography variant="body1">{selectedRequest.adminNotes}</Typography>
                  </Box>
                )}
              </Box>
            )}
          </DialogContent>
          <DialogActions sx={{ p: { xs: 2, sm: 3 } }}>
            <Button 
              onClick={() => setDialogOpen(false)}
              disabled={actionLoading}
            >
              Cancel
            </Button>
            {(actionType === 'approve' || actionType === 'reject') && (
              <Button
                onClick={handleSubmitAction}
                variant="contained"
                color={actionType === 'approve' ? 'success' : 'error'}
                disabled={actionLoading}
                startIcon={actionLoading ? <CircularProgress size={16} /> : undefined}
              >
                {actionLoading 
                  ? (actionType === 'approve' ? 'Approving...' : 'Rejecting...')
                  : (actionType === 'approve' ? 'Approve Request' : 'Reject Request')
                }
              </Button>
            )}
          </DialogActions>
        </Dialog>
      </Box>
    </PageLayout>
  );
}
