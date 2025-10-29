'use client';

import { useState, useEffect, useCallback } from 'react';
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
  IconButton,
  Tooltip,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
  ListItemSecondaryAction,
  Divider,
  Switch,
  FormControlLabel,
  Pagination,
  useMediaQuery,
  useTheme,
  Avatar,
  Badge,
} from '@mui/material';
import {
  CheckCircle,
  Cancel,
  Visibility,
  Schedule,
  AccountBalance,
  Refresh,
  KeyboardArrowRight,
  Person,
  Payment,
  CalendarToday,
  AttachMoney,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
  ViewUserPopup,
} from '@/components';
import { 
  getWithdrawalsWithPagination,
  getWithdrawalStats,
  updateWithdrawalStatus,
  getUserProfile,
  Withdrawal,
  UserProfile,
  getWithdrawalRequestsEnabled,
  setWithdrawalRequestsEnabledFirebase,
  searchWithdrawalsByEmail,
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
      {value === index && <Box sx={{ py: 2 }}>{children}</Box>}
    </div>
  );
}

export default function AdminWithdrawalsPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, userProfile, loading } = useFirebase();
  
  // State management
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loadingWithdrawals, setLoadingWithdrawals] = useState(false);
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<Withdrawal | null>(null);
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [actionType, setActionType] = useState<'approved' | 'rejected'>('approved');
  const [notes, setNotes] = useState('');
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [userForDetails, setUserForDetails] = useState<UserProfile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [userNames, setUserNames] = useState<Record<string, string>>({});
  const [userEmails, setUserEmails] = useState<Record<string, string>>({});
  const [parentInfo, setParentInfo] = useState<Record<string, { name: string; email: string }>>({});
  const [withdrawalRequestsEnabled, setWithdrawalRequestsEnabled] = useState(true);
  const [searchEmail, setSearchEmail] = useState('');
  const [isSearchMode, setIsSearchMode] = useState(false);
  const [searchLastDoc, setSearchLastDoc] = useState<any>(null);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [stats, setStats] = useState({
    pending: 0,
    approved: 0,
    rejected: 0,
    total: 0
  });

  const ITEMS_PER_PAGE = 10;

  // Check authentication and admin status
  useEffect(() => {
    if (!loading && !user) {
      router.push('/auth');
    } else if (userProfile && userProfile.role !== 'admin') {
      router.push('/dashboard');
    }
  }, [user, userProfile, loading, router]);

  // Load stats and initial data
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadStats();
      loadWithdrawalsForTab(0, true); // Always start with pending tab
    }
  }, [userProfile]);

  // Handle search email changes
  useEffect(() => {
    if (searchEmail && searchEmail.trim()) {
      setIsSearchMode(true);
      setSearchLastDoc(null);
      setWithdrawals([]);
      setCurrentPage(1);
      setHasMore(true);
      loadSearchResults(true);
    } else {
      setIsSearchMode(false);
      setSearchLastDoc(null);
      // Reload normal withdrawals when search is cleared
      if (userProfile?.role === 'admin') {
        setWithdrawals([]);
        setLastDoc(null);
        setCurrentPage(1);
        setHasMore(true);
        loadWithdrawalsForTab(tabValue, true);
      }
    }
  }, [searchEmail]);

  const loadStats = async () => {
    try {
      const withdrawalRequestsEnabled = await getWithdrawalRequestsEnabled();
      setWithdrawalRequestsEnabled(withdrawalRequestsEnabled);
      const withdrawalStats = await getWithdrawalStats();
      setStats(withdrawalStats);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadSearchResults = async (reset = false) => {
    if (!searchEmail || !searchEmail.trim() || userProfile?.role !== 'admin') return;
    
    setLoadingWithdrawals(true);
    try {
      const status = tabValue === 0 ? 'pending' : 'all';
      const startDoc = reset ? null : searchLastDoc;
      
      console.log(`Loading search results for email: ${searchEmail}, status: ${status}, reset: ${reset}`);
      
      const result = await searchWithdrawalsByEmail(
        searchEmail,
        status,
        ITEMS_PER_PAGE,
        startDoc
      );
      
      console.log(`Loaded ${result.withdrawals.length} search results`);
      
      if (reset) {
        setWithdrawals(result.withdrawals);
        setCurrentPage(1);
      } else {
        setWithdrawals(prev => [...prev, ...result.withdrawals]);
      }
      
      setSearchLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
      
      // Load user names and parent info for new withdrawals
      const newUserIds = result.withdrawals
        .map(w => w.userId)
        .filter(id => !userNames[id]);
      
      if (newUserIds.length > 0) {
        const newNames: Record<string, string> = {};
        const newEmails: Record<string, string> = {};
        const newParentInfo: Record<string, { name: string; email: string }> = {};
        
        for (const userId of newUserIds) {
          try {
            const userProfile = await getUserProfile(userId);
            if (userProfile) {
              newNames[userId] = userProfile.displayName || userProfile.email || userId;
              newEmails[userId] = userProfile.email || '';
              
              // Fetch parent information if user has a parent
              if (userProfile.parentId) {
                try {
                  const parentProfile = await getUserProfile(userProfile.parentId);
                  if (parentProfile) {
                    newParentInfo[userId] = {
                      name: parentProfile.displayName || parentProfile.email || 'Unknown Parent',
                      email: parentProfile.email || 'No email'
                    };
                  }
                } catch (error) {
                  console.error(`Error loading parent for user ${userId}:`, error);
                  newParentInfo[userId] = {
                    name: 'Unknown Parent',
                    email: 'No email'
                  };
                }
              }
            }
          } catch (error) {
            console.error(`Error loading user ${userId}:`, error);
            newNames[userId] = 'Unknown User';
            newEmails[userId] = '';
          }
        }
        setUserNames(prev => ({ ...prev, ...newNames }));
        setUserEmails(prev => ({ ...prev, ...newEmails }));
        setParentInfo(prev => ({ ...prev, ...newParentInfo }));
      }
    } catch (error) {
      console.error('Error loading search results:', error);
    } finally {
      setLoadingWithdrawals(false);
    }
  };

  const loadWithdrawalsForTab = async (tabIndex: number, reset = false) => {
    if (userProfile?.role !== 'admin') return;
    
    setLoadingWithdrawals(true);
    try {
      const status = tabIndex === 0 ? 'pending' : 'all';
      const startDoc = reset ? null : lastDoc;
      
      console.log(`Loading withdrawals for tab ${tabIndex}, status: ${status}, reset: ${reset}`);
      
      const result = await getWithdrawalsWithPagination(
        status,
        ITEMS_PER_PAGE,
        startDoc
      );
      
      console.log(`Loaded ${result.withdrawals.length} withdrawals for tab ${tabIndex}`);
      console.log('Withdrawals:', result.withdrawals.map(w => ({ id: w.id, status: w.status, amount: w.amount })));
      
      if (reset) {
        setWithdrawals(result.withdrawals);
        setCurrentPage(1);
      } else {
        setWithdrawals(prev => [...prev, ...result.withdrawals]);
      }
      
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
      
      // Load user names and parent info for new withdrawals
      const newUserIds = result.withdrawals
        .map(w => w.userId)
        .filter(id => !userNames[id]);
      
      if (newUserIds.length > 0) {
        const newNames: Record<string, string> = {};
        const newEmails: Record<string, string> = {};
        const newParentInfo: Record<string, { name: string; email: string }> = {};
        
        for (const userId of newUserIds) {
          try {
            const userProfile = await getUserProfile(userId);
            if (userProfile) {
              newNames[userId] = userProfile.displayName || userProfile.email || userId;
              newEmails[userId] = userProfile.email || '';
              
              // Fetch parent information if user has a parent
              if (userProfile.parentId) {
                try {
                  const parentProfile = await getUserProfile(userProfile.parentId);
                  if (parentProfile) {
                    newParentInfo[userId] = {
                      name: parentProfile.displayName || parentProfile.email || 'Unknown Parent',
                      email: parentProfile.email || 'No email'
                    };
                  }
                } catch (error) {
                  console.error(`Error loading parent for user ${userId}:`, error);
                  newParentInfo[userId] = {
                    name: 'Unknown Parent',
                    email: 'No email'
                  };
                }
              }
            }
          } catch (error) {
            console.error(`Error loading user ${userId}:`, error);
            newNames[userId] = 'Unknown User';
            newEmails[userId] = '';
          }
        }
        setUserNames(prev => ({ ...prev, ...newNames }));
        setUserEmails(prev => ({ ...prev, ...newEmails }));
        setParentInfo(prev => ({ ...prev, ...newParentInfo }));
        console.log('User names:', newNames);
        console.log('User emails:', newEmails);
        console.log('Parent info:', newParentInfo);
        
      }
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    } finally {
      setLoadingWithdrawals(false);
    }
  };

  const loadWithdrawals = useCallback(async (reset = false) => {
    if (userProfile?.role !== 'admin') return;
    
    setLoadingWithdrawals(true);
    try {
      const status = tabValue === 0 ? 'pending' : 'all';
      const startDoc = reset ? null : lastDoc;
      
      const result = await getWithdrawalsWithPagination(
        status,
        ITEMS_PER_PAGE,
        startDoc
      );
      
      if (reset) {
        setWithdrawals(result.withdrawals);
        setCurrentPage(1);
      } else {
        setWithdrawals(prev => [...prev, ...result.withdrawals]);
      }
      
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
      
      // Load user names and parent info for new withdrawals
      const newUserIds = result.withdrawals
        .map(w => w.userId)
        .filter(id => !userNames[id]);
      
      if (newUserIds.length > 0) {
        const newNames: Record<string, string> = {};
        const newEmails: Record<string, string> = {};
        const newParentInfo: Record<string, { name: string; email: string }> = {};
        
        for (const userId of newUserIds) {
          try {
            const userProfile = await getUserProfile(userId);
            if (userProfile) {
              newNames[userId] = userProfile.displayName || userProfile.email || userId;
              newEmails[userId] = userProfile.email || '';
              
              // Fetch parent information if user has a parent
              if (userProfile.parentId) {
                try {
                  const parentProfile = await getUserProfile(userProfile.parentId);
                  if (parentProfile) {
                    newParentInfo[userId] = {
                      name: parentProfile.displayName || parentProfile.email || 'Unknown Parent',
                      email: parentProfile.email || 'No email'
                    };
                  }
                } catch (error) {
                  console.error(`Error loading parent for user ${userId}:`, error);
                  newParentInfo[userId] = {
                    name: 'Unknown Parent',
                    email: 'No email'
                  };
                }
              }
            }
          } catch (error) {
            console.error(`Error loading user ${userId}:`, error);
            newNames[userId] = userId;
            newEmails[userId] = '';
          }
        }
        setUserNames(prev => ({ ...prev, ...newNames }));
        setUserEmails(prev => ({ ...prev, ...newEmails }));
        setParentInfo(prev => ({ ...prev, ...newParentInfo }));
      }
    } catch (error) {
      console.error('Error loading withdrawals:', error);
    } finally {
      setLoadingWithdrawals(false);
    }
  }, [userProfile, tabValue, lastDoc, userNames]);

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
    setWithdrawals([]);
    setLastDoc(null);
    setSearchLastDoc(null);
    setCurrentPage(1);
    setHasMore(true);
    
    // Load withdrawals for the new tab immediately
    if (userProfile?.role === 'admin') {
      if (isSearchMode && searchEmail) {
        loadSearchResults(true);
      } else {
        loadWithdrawalsForTab(newValue, true);
      }
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !loadingWithdrawals) {
      setCurrentPage(prev => prev + 1);
      if (isSearchMode && searchEmail) {
        loadSearchResults(false);
      } else {
        loadWithdrawalsForTab(tabValue, false);
      }
    }
  };

  const handleViewWithdrawal = async (withdrawal: Withdrawal) => {
    setSelectedWithdrawal(withdrawal);
    try {
      const user = await getUserProfile(withdrawal.userId);
      setSelectedUser(user);
    } catch (error) {
      console.error('Error loading user:', error);
    }
    setActionModalOpen(true);
  };

  const handleViewUserDetails = async (userId: string) => {
    try {
      const userProfile = await getUserProfile(userId);
      setUserForDetails(userProfile);
      setShowUserDetails(true);
    } catch (error) {
      console.error('Error fetching user profile:', error);
    }
  };

  const handleSubmitAction = async () => {
    if (!selectedWithdrawal) return;
    
    if (submitting) return;
    
    setSubmitting(true);
    try {
      await updateWithdrawalStatus(selectedWithdrawal.id, actionType, notes);
      
      // Reload data
      await loadStats();
      setWithdrawals([]);
      setLastDoc(null);
      setSearchLastDoc(null);
      setCurrentPage(1);
      setHasMore(true);
      
      if (isSearchMode && searchEmail) {
        await loadSearchResults(true);
      } else {
        await loadWithdrawalsForTab(tabValue, true);
      }
      
      // Close modal
      setActionModalOpen(false);
      setSelectedWithdrawal(null);
      setSelectedUser(null);
      setNotes('');
      
    } catch (error) {
      console.error('Error updating withdrawal status:', error);
    } finally {
      setSubmitting(false);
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

  const generateTransactionId = (withdrawalId: string, userId: string) => {
    const timestamp = Date.now().toString(36);
    const userIdShort = userId.substring(0, 8);
    return `WD-${withdrawalId.substring(0, 8)}-${userIdShort}-${timestamp}`.toUpperCase();
  };

  // Since we're now filtering on the server side, we can use withdrawals directly
  const filteredWithdrawals = withdrawals;

  // Debug logging
  console.log(`Tab ${tabValue}: Total withdrawals: ${withdrawals.length}`);
  console.log('All withdrawals:', withdrawals.map(w => ({ id: w.id, status: w.status, amount: w.amount })));

  const handleWithdrawalRequestsEnabled = (checked: boolean) => {
    setWithdrawalRequestsEnabled(checked);
    setWithdrawalRequestsEnabledFirebase(checked);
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

  if (!user || userProfile?.role !== 'admin') {
    return <AuthStatus />;
  }

  const renderWithdrawalCard = (withdrawal: Withdrawal) => (
    <Card key={withdrawal.id} sx={{ mb: 2, position: 'relative' }}>
      <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.main' }}>
              <Person />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {userNames[withdrawal.userId] || withdrawal.userId}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                ID: {withdrawal.userId}
              </Typography>
              <Typography variant="caption" color="primary" display="block">
                TX: {generateTransactionId(withdrawal.id, withdrawal.userId)}
              </Typography>
              {parentInfo[withdrawal.userId] && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Referred by: {parentInfo[withdrawal.userId].name}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Parent Email: {parentInfo[withdrawal.userId].email}
                  </Typography>
                </Box>
              )}
            </Box>
          </Box>
          
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
              {formatAmount(withdrawal.amount)}
            </Typography>
            <Chip
              label={withdrawal.status}
              color={getStatusColor(withdrawal.status) as any}
              icon={getStatusIcon(withdrawal.status)}
              size="small"
              sx={{ mt: 1 }}
            />
          </Box>
        </Box>

        <Divider sx={{ my: 2 }} />

        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)' }, gap: 2, mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Payment color="action" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Payment Method
              </Typography>
              <Typography variant="body1">
                {withdrawal.paymentMethod}
              </Typography>
            </Box>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CalendarToday color="action" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Requested
              </Typography>
              <Typography variant="body1">
                {formatDate(withdrawal.requestedAt)}
              </Typography>
            </Box>
          </Box>
        </Box>

        {(withdrawal.bankAccountTitle || withdrawal.accountTitle) && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Account Details
            </Typography>
            {withdrawal.bankAccountTitle && (
              <Typography variant="body2">
                {withdrawal.bankAccountTitle} - {withdrawal.bankAccountNumber}
              </Typography>
            )}
            {withdrawal.accountTitle && (
              <Typography variant="body2">
                {withdrawal.accountTitle} - {withdrawal.accountNumber}
              </Typography>
            )}
          </Box>
        )}

        {withdrawal.status !== 'pending' && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
            <CalendarToday color="action" />
            <Box>
              <Typography variant="body2" color="text.secondary">
                Processed
              </Typography>
              <Typography variant="body1">
                {withdrawal.processedAt ? formatDate(withdrawal.processedAt) : '-'}
              </Typography>
            </Box>
          </Box>
        )}

        {withdrawal.notes && (
          <Box sx={{ mb: 2 }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Notes
            </Typography>
            <Typography variant="body2">
              {withdrawal.notes}
            </Typography>
          </Box>
        )}

        <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end' }}>
          <Button
            variant="outlined"
            size="small"
            startIcon={<Visibility />}
            onClick={() => handleViewUserDetails(withdrawal.userId)}
          >
            View User
          </Button>
          {withdrawal.status === 'pending' && (
            <>
              <Button
                variant="outlined"
                color="error"
                size="small"
                onClick={() => {
                  setActionType('rejected');
                  handleViewWithdrawal(withdrawal);
                }}
              >
                Reject
              </Button>
              <Button
                variant="contained"
                color="success"
                size="small"
                onClick={() => {
                  setActionType('approved');
                  handleViewWithdrawal(withdrawal);
                }}
              >
                Approve
              </Button>
            </>
          )}
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <PageLayout>
      <Box sx={{ maxWidth: 1400, mx: 'auto', p: { xs: 1, sm: 2, md: 3 } }}>
        {/* Header */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
          <AccountBalance color="primary" sx={{ fontSize: { xs: 24, sm: 32 } }} />
          <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold', fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
            Withdrawal Management
          </Typography>
        </Box>

        {/* Withdrawal Requests Toggle */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                  Withdrawal Requests
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Enable or disable new withdrawal requests from users
                </Typography>
              </Box>
              <FormControlLabel
                control={
                  <Switch
                    checked={withdrawalRequestsEnabled}
                    onChange={(e) => handleWithdrawalRequestsEnabled(e.target.checked)}
                    color="primary"
                  />
                }
                label={withdrawalRequestsEnabled ? 'Enabled' : 'Disabled'}
              />
            </Box>
          </CardContent>
        </Card>

        {/* Stats Cards */}
        <Box sx={{ 
          display: 'grid', 
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(200px, 1fr))' }, 
          gap: 2, 
          mb: 3 
        }}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Badge badgeContent={stats.pending} color="warning">
                  <Schedule color="warning" />
                </Badge>
                <Box>
                  <Typography variant="h6" color="warning.main">
                    Pending
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {stats.pending}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Badge badgeContent={stats.approved} color="success">
                  <CheckCircle color="success" />
                </Badge>
                <Box>
                  <Typography variant="h6" color="success.main">
                    Approved
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {stats.approved}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Badge badgeContent={stats.rejected} color="error">
                  <Cancel color="error" />
                </Badge>
                <Box>
                  <Typography variant="h6" color="error.main">
                    Rejected
                  </Typography>
                  <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                    {stats.rejected}
                  </Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Box>

        {/* Search Section */}
        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                Search Withdrawals
              </Typography>
            </Box>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <TextField
                fullWidth
                label="Search by Email"
                value={searchEmail}
                onChange={(e) => setSearchEmail(e.target.value)}
                placeholder="Enter user email to filter withdrawals..."
                variant="outlined"
                size="small"
                sx={{ maxWidth: 400 }}
              />
              {searchEmail && (
                <Button
                  variant="outlined"
                  size="small"
                  onClick={() => setSearchEmail('')}
                  sx={{ minWidth: 'auto' }}
                >
                  Clear
                </Button>
              )}
            </Box>
            {searchEmail && (
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                Showing results for: "{searchEmail}" ({filteredWithdrawals.length} found)
              </Typography>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Card>
          <CardContent>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={tabValue} onChange={handleTabChange}>
                <Tab label={`Pending (${stats.pending})`} />
                <Tab label={`Processed (${stats.approved + stats.rejected})`} />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              {loadingWithdrawals && withdrawals.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : filteredWithdrawals.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    {searchEmail ? `No pending withdrawal requests found for "${searchEmail}".` : 'No pending withdrawal requests.'}
                  </Typography>
                  {searchEmail && (
                    <Button
                      variant="outlined"
                      onClick={() => setSearchEmail('')}
                      sx={{ mt: 2 }}
                    >
                      Clear Search
                    </Button>
                  )}
                </Box>
              ) : (
                <Box>
                  {filteredWithdrawals.map(renderWithdrawalCard)}
                  
                  {hasMore && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                      <Button
                        variant="outlined"
                        onClick={handleLoadMore}
                        disabled={loadingWithdrawals}
                        startIcon={loadingWithdrawals ? <CircularProgress size={20} /> : <KeyboardArrowRight />}
                      >
                        {loadingWithdrawals ? 'Loading...' : 'Load More'}
                      </Button>
                    </Box>
                  )}
                </Box>
              )}
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              {loadingWithdrawals && withdrawals.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
                  <CircularProgress />
                </Box>
              ) : filteredWithdrawals.length === 0 ? (
                <Box sx={{ textAlign: 'center', py: 4 }}>
                  <Typography variant="body1" color="text.secondary">
                    {searchEmail ? `No processed withdrawal requests found for "${searchEmail}".` : 'No processed withdrawal requests.'}
                  </Typography>
                  {searchEmail && (
                    <Button
                      variant="outlined"
                      onClick={() => setSearchEmail('')}
                      sx={{ mt: 2 }}
                    >
                      Clear Search
                    </Button>
                  )}
                </Box>
              ) : (
                <Box>
                  {filteredWithdrawals.map(renderWithdrawalCard)}
                  
                  {hasMore && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
                      <Button
                        variant="outlined"
                        onClick={handleLoadMore}
                        disabled={loadingWithdrawals}
                        startIcon={loadingWithdrawals ? <CircularProgress size={20} /> : <KeyboardArrowRight />}
                      >
                        {loadingWithdrawals ? 'Loading...' : 'Load More'}
                      </Button>
                    </Box>
                  )}
                </Box>
              )}
            </TabPanel>
          </CardContent>
        </Card>
      </Box>

      {/* Action Modal */}
      <Dialog 
        open={actionModalOpen} 
        onClose={() => setActionModalOpen(false)}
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
          {actionType === 'approved' ? 'Approve' : 'Reject'} Withdrawal Request
        </DialogTitle>
        <DialogContent sx={{ p: { xs: 2, sm: 3 } }}>
          {selectedWithdrawal && selectedUser && (
            <Box>
              <Typography variant="h6" sx={{ mb: 2 }}>
                Withdrawal Details
              </Typography>
              
              <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(200px, 1fr))' }, gap: 2, mb: 3 }}>
                <Box>
                  <Typography variant="body2" color="text.secondary">User</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold' }}>
                    {selectedUser.displayName || selectedUser.email}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Ad Watch Rs: {selectedUser.adsWatchEarning} <br />
                    Direct Referral Rs: {selectedUser.directReferralEarning} <br />
                    Indirect Referral Rs: {selectedUser.indirectReferralEarning} <br />
                    Total Earnings Rs: {selectedUser.totalEarnings} <br />
                  </Typography>
                  {selectedUser.parentId && parentInfo[selectedWithdrawal.userId] && (
                    <Box sx={{ mt: 1, p: 1, bgcolor: 'grey.50', borderRadius: 1 }}>
                      <Typography variant="caption" color="text.secondary" display="block">
                        <strong>Referred by:</strong> {parentInfo[selectedWithdrawal.userId].name}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" display="block">
                        <strong>Parent Email:</strong> {parentInfo[selectedWithdrawal.userId].email}
                      </Typography>
                    </Box>
                  )}
                </Box>
                
                <Box>
                  <Typography variant="body2" color="text.secondary">Initial  Trx</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                    {selectedUser.initialPaymentId}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="body2" color="text.secondary">Amount</Typography>
                  <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                    {formatAmount(selectedWithdrawal.amount)}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="body2" color="text.secondary">Payment Method</Typography>
                  <Typography variant="body1">
                    {selectedWithdrawal.paymentMethod}
                  </Typography>
                </Box>
                
                <Box>
                  <Typography variant="body2" color="text.secondary">Requested</Typography>
                  <Typography variant="body1">
                    {formatDate(selectedWithdrawal.requestedAt)}
                  </Typography>
                </Box>
              </Box>

              {(selectedWithdrawal.bankAccountTitle || selectedWithdrawal.accountTitle) && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    Account Details
                  </Typography>
                  <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(auto-fit, minmax(200px, 1fr))' }, gap: 2 }}>
                    {selectedWithdrawal.bankAccountTitle && (
                      <>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Bank Account Title</Typography>
                          <Typography variant="body1">
                            {selectedWithdrawal.bankAccountTitle}
                          </Typography>
                        </Box>
                        
                        <Box>
                          <Typography variant="body2" color="text.secondary">Bank Account Number</Typography>
                          <Typography variant="body1">
                            {selectedWithdrawal.bankAccountNumber}
                          </Typography>
                        </Box>
                      </>
                    )}
                    {selectedWithdrawal.accountTitle && (
                      <>
                        <Box>
                          <Typography variant="body2" color="text.secondary">Account Title</Typography>
                          <Typography variant="body1">
                            {selectedWithdrawal.accountTitle}
                          </Typography>
                        </Box>
                        
                        <Box>
                          <Typography variant="body2" color="text.secondary">Account Number</Typography>
                          <Typography variant="body1">
                            {selectedWithdrawal.accountNumber}
                          </Typography>
                        </Box>
                      </>
                    )}
                  </Box>
                </Box>
              )}

              {selectedWithdrawal.paymentDetails && (
                <Box sx={{ mb: 3 }}>
                  <Typography variant="h6" sx={{ mb: 1 }}>
                    Additional Details
                  </Typography>
                  <Typography variant="body1">
                    {selectedWithdrawal.paymentDetails}
                  </Typography>
                </Box>
              )}

              <TextField
                fullWidth
                label="Notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                multiline
                rows={3}
                placeholder={`Enter notes for ${actionType === 'approved' ? 'approval' : 'rejection'}...`}
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ 
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1,
          p: { xs: 2, sm: 3 }
        }}>
          <Button 
            onClick={() => setActionModalOpen(false)}
            sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
          >
            Cancel
          </Button>
          <Button
            variant="contained"
            color={actionType === 'approved' ? 'success' : 'error'}
            onClick={() => {
              setActionType(actionType === 'approved' ? 'rejected' : 'approved');
            }}
            sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
          >
            Switch to {actionType === 'approved' ? 'Reject' : 'Approve'}
          </Button>
          <Button 
            variant="contained" 
            color={actionType === 'approved' ? 'success' : 'error'}
            onClick={handleSubmitAction}
            disabled={submitting}
            sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
          >
            {submitting ? <CircularProgress size={20} /> : `${actionType === 'approved' ? 'Approve' : 'Reject'} Request`}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Enhanced User Details Popup */}
      <ViewUserPopup
        open={showUserDetails}
        onClose={() => setShowUserDetails(false)}
        user={userForDetails}
      />
    </PageLayout>
  );
}

