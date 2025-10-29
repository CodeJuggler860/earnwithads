'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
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
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  Divider,
  Stack,
} from '@mui/material';
import {
  Add,
  CheckCircle,
  Cancel,
  Schedule,
  AccountBalance,
  Refresh,
  MoneyOff,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
  WithdrawalForm,
} from '@/components';
import { 
  getUserWithdrawals,
  getWithdrawalRequestsEnabled,
  hasPendingWithdrawal,
  requestWithdrawal,
  getTotalWithdrawnAmount,
  Withdrawal,
} from '@/lib/firebase-utils';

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
      id={`withdrawal-tabpanel-${index}`}
      aria-labelledby={`withdrawal-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ py: 3 }}>{children}</Box>}
    </div>
  );
}

export default function WithdrawalsPage() {
  const router = useRouter();
  const { user, userProfile, loading } = useFirebase();
  
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [withdrawalModalOpen, setWithdrawalModalOpen] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [successMessage, setSuccessMessage] = useState('');
  const [withdrawalRequestsEnabled, setWithdrawalRequestsEnabled] = useState(false);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  // Check authentication
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    }
  }, [user, loading, router]);

  // Load withdrawals
  useEffect(() => {
    if (user) {
      loadWithdrawals();
    }
  }, [user]);

  const loadWithdrawals = useCallback(async () => {
    if (!user) return;
    
    setLoadingWithdrawals(true);
    try {
      const withdrawalRequestsEnabled = await getWithdrawalRequestsEnabled();
      setWithdrawalRequestsEnabled(withdrawalRequestsEnabled);
      const userWithdrawals = await getUserWithdrawals(user.uid);
      setWithdrawals(userWithdrawals);
      
      // Check if user has pending withdrawal
      const pending = await hasPendingWithdrawal(user.uid);
      setHasPending(pending);
      
      // Load total withdrawn amount
      const withdrawn = await getTotalWithdrawnAmount(user.uid);
      setTotalWithdrawn(withdrawn);
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    } finally {
      setLoadingWithdrawals(false);
    }
  }, [user]);

  const handleSubmitWithdrawal = async (data: {
    amount: number;
    paymentMethod: string;
    paymentDetails: string;
    bankAccountTitle?: string;
    bankAccountNumber?: string;
    accountTitle?: string;
    accountNumber?: string;
  }) => {
    if (!user) return;
    
    try {
      await requestWithdrawal(
        user.uid,
        data.amount,
        data.paymentMethod,
        data.paymentDetails,
        data.bankAccountTitle,
        data.bankAccountNumber,
        data.accountTitle,
        data.accountNumber
      );
      
      // Close modal and show success message
      setWithdrawalModalOpen(false);
      setSuccessMessage('Withdrawal request submitted successfully!');
      
      // Reload withdrawals
      await loadWithdrawals();
      
      // Clear success message after 5 seconds
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      console.error('Error requesting withdrawal:', error);
      throw error; // Re-throw to let the form handle the error
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved': return 'success';
      case 'rejected': return 'error';
      case 'pending': return 'warning';
      default: return 'default';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'approved': return <CheckCircle />;
      case 'rejected': return <Cancel />;
      case 'pending': return <Schedule />;
      default: return undefined;
    }
  };

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    try {
      const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (error) {
      return 'N/A';
    }
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
      style: 'currency',
      currency: 'PKR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const pendingWithdrawals = withdrawals.filter(w => w.status === 'pending');
  const processedWithdrawals = withdrawals.filter(w => w.status !== 'pending');

  // Mobile withdrawal card component
  const WithdrawalCard = ({ withdrawal, isPending = false }: { withdrawal: Withdrawal; isPending?: boolean }) => (
    <Card variant="outlined" sx={{ mb: 2 }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            {formatAmount(withdrawal.amount)}
          </Typography>
          <Chip
            label={withdrawal.status}
            color={getStatusColor(withdrawal.status) as any}
            icon={getStatusIcon(withdrawal.status)}
            size="small"
          />
        </Box>
        
        <Stack spacing={1.5}>
          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Payment Method
            </Typography>
            <Typography variant="body1">
              {withdrawal.paymentMethod}
            </Typography>
          </Box>

          {(withdrawal.bankAccountTitle || withdrawal.accountTitle) && (
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                Account Details
              </Typography>
              {withdrawal.bankAccountTitle && (
                <Box>
                  <Typography variant="body2">
                    {withdrawal.bankAccountTitle}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {withdrawal.bankAccountNumber}
                  </Typography>
                </Box>
              )}
              {withdrawal.accountTitle && (
                <Box>
                  <Typography variant="body2">
                    {withdrawal.accountTitle}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {withdrawal.accountNumber}
                  </Typography>
                </Box>
              )}
            </Box>
          )}

          <Box>
            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
              Requested
            </Typography>
            <Typography variant="body2">
              {formatDate(withdrawal.requestedAt)}
            </Typography>
          </Box>

          {!isPending && withdrawal.processedAt && (
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                Processed
              </Typography>
              <Typography variant="body2">
                {formatDate(withdrawal.processedAt)}
              </Typography>
            </Box>
          )}

          {!isPending && withdrawal.notes && (
            <Box>
              <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 500 }}>
                Notes
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {withdrawal.notes}
              </Typography>
            </Box>
          )}
        </Stack>
      </CardContent>
    </Card>
  );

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
    <PageLayout>
      <Box sx={{ maxWidth: 1200, mx: 'auto', p: { xs: 1, sm: 2, md: 3 } }}>
        {/* Header */}
        <Box sx={{ 
          display: 'flex', 
          flexDirection: { xs: 'column', sm: 'row' },
          justifyContent: 'space-between', 
          alignItems: { xs: 'stretch', sm: 'center' }, 
          gap: 2,
          mb: 3 
        }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
            Withdrawals {withdrawalRequestsEnabled ? '' : 'Disabled'}
          </Typography>
          {withdrawalRequestsEnabled && (
          <Button
            variant="contained"
            startIcon={<Add />}
            onClick={() => setWithdrawalModalOpen(true)}
            disabled={hasPending || !userProfile || userProfile.balance < (userProfile.minWithdrawalLimit || 100)}
            sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
          >
            Request Withdrawal
          </Button>
          )}
        </Box>

        {/* Success Message */}
        {successMessage && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {successMessage}
          </Alert>
        )}

        {/* Balance Info */}
        {userProfile && (
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <AccountBalance color="primary" />
                <Typography variant="h6">
                  Available Balance: {formatAmount(userProfile.balance)}
                </Typography>
              </Box>
              
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                <MoneyOff color="error" />
                <Typography variant="h6">
                  Total Withdrawn: {formatAmount(totalWithdrawn)}
                </Typography>
              </Box>
              
              {hasPending && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  You have a pending withdrawal request. Please wait for it to be processed before requesting a new one.
                </Alert>
              )}
              
              {userProfile.balance < (userProfile.minWithdrawalLimit || 100) && (
                <Alert severity="info">
                  Minimum withdrawal amount is Rs. {userProfile.minWithdrawalLimit || 100}
                </Alert>
              )}
            </CardContent>
          </Card>
        )}

        {/* Withdrawals Table */}
        <Card>
          <CardContent>
            <Box sx={{ 
              display: 'flex', 
              flexDirection: { xs: 'column', sm: 'row' },
              justifyContent: 'space-between', 
              alignItems: { xs: 'stretch', sm: 'center' }, 
              gap: 2,
              mb: 2 
            }}>
              <Typography variant="h6">
                Withdrawal History
              </Typography>
              <Button
                startIcon={<Refresh />}
                onClick={loadWithdrawals}
                disabled={loadingWithdrawals}
                size="small"
                sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
              >
                Refresh
              </Button>
            </Box>

            {/* Tabs */}
            <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
              <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
                <Tab label={`Pending (${pendingWithdrawals.length})`} />
                <Tab label={`Processed (${processedWithdrawals.length})`} />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              {loadingWithdrawals ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : pendingWithdrawals.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    No pending withdrawal requests.
                  </Typography>
                </Box>
              ) : (
                <>
                  {/* Mobile View - Cards */}
                  <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                    {pendingWithdrawals.map((withdrawal) => (
                      <WithdrawalCard key={withdrawal.id} withdrawal={withdrawal} isPending={true} />
                    ))}
                  </Box>

                  {/* Desktop View - Table */}
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
                      <Table sx={{ minWidth: 650 }}>
                        <TableHead>
                          <TableRow>
                            <TableCell>Amount</TableCell>
                            <TableCell>Payment Method</TableCell>
                            <TableCell>Account Details</TableCell>
                            <TableCell>Requested</TableCell>
                            <TableCell>Status</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {pendingWithdrawals.map((withdrawal) => (
                            <TableRow key={withdrawal.id}>
                              <TableCell>
                                <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                                  {formatAmount(withdrawal.amount)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {withdrawal.paymentMethod}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                {withdrawal.bankAccountTitle && (
                                  <Box>
                                    <Typography variant="body2">
                                      {withdrawal.bankAccountTitle}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                      {withdrawal.bankAccountNumber}
                                    </Typography>
                                  </Box>
                                )}
                                {withdrawal.accountTitle && (
                                  <Box>
                                    <Typography variant="body2">
                                      {withdrawal.accountTitle}
                                    </Typography>
                                    <Typography variant="caption" color="text.secondary">
                                       {withdrawal.accountNumber}
                                    </Typography>
                                  </Box>
                                )}
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {formatDate(withdrawal.requestedAt)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={withdrawal.status}
                                  color={getStatusColor(withdrawal.status) as any}
                                  icon={getStatusIcon(withdrawal.status)}
                                  size="small"
                                />
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                </>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              {loadingWithdrawals ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : processedWithdrawals.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    No processed withdrawal requests.
                  </Typography>
                </Box>
              ) : (
                <>
                  {/* Mobile View - Cards */}
                  <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                    {processedWithdrawals.map((withdrawal) => (
                      <WithdrawalCard key={withdrawal.id} withdrawal={withdrawal} isPending={false} />
                    ))}
                  </Box>

                  {/* Desktop View - Table */}
                  <Box sx={{ display: { xs: 'none', md: 'block' } }}>
                    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto' }}>
                      <Table sx={{ minWidth: 650 }}>
                        <TableHead>
                          <TableRow>
                            <TableCell>Amount</TableCell>
                            <TableCell>Payment Method</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Requested</TableCell>
                            <TableCell>Processed</TableCell>
                            <TableCell>Notes</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {processedWithdrawals.map((withdrawal) => (
                            <TableRow key={withdrawal.id}>
                              <TableCell>
                                <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                                  {formatAmount(withdrawal.amount)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {withdrawal.paymentMethod}
                                </Typography>
                                {withdrawal.bankAccountTitle && (
                                  <Typography variant="caption" color="text.secondary">
                                    {withdrawal.bankAccountTitle}
                                  </Typography>
                                )}
                                {withdrawal.accountTitle && (
                                  <Typography variant="caption" color="text.secondary">
                                    {withdrawal.accountTitle}
                                  </Typography>
                                )}
                              </TableCell>
                              <TableCell>
                                <Chip
                                  label={withdrawal.status}
                                  color={getStatusColor(withdrawal.status) as any}
                                  icon={getStatusIcon(withdrawal.status)}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {formatDate(withdrawal.requestedAt)}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">
                                  {withdrawal.processedAt ? formatDate(withdrawal.processedAt) : '-'}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2" color="text.secondary">
                                  {withdrawal.notes || '-'}
                                </Typography>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Box>
                </>
              )}
            </TabPanel>
          </CardContent>
        </Card>
      </Box>

      {/* Withdrawal Request Modal */}
      <Dialog 
        open={withdrawalModalOpen} 
        onClose={() => setWithdrawalModalOpen(false)}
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
        <DialogTitle>Request Withdrawal</DialogTitle>
        <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
          {userProfile && (
            <WithdrawalForm
              minWithdrawalLimit={userProfile.minWithdrawalLimit || 100}
              userBalance={userProfile.balance}
              onSubmit={handleSubmitWithdrawal}
              onCancel={() => setWithdrawalModalOpen(false)}
              disabled={hasPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </PageLayout>
  );
}

