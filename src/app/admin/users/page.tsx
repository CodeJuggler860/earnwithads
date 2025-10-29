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
  IconButton,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Switch,
  FormControlLabel,
  Avatar,
  Divider,
  Alert,
  useTheme,
  useMediaQuery,
  Grid,
  Badge,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  ListItemSecondaryAction,
  Tooltip,
  Fab,
  Drawer,
  AppBar,
  Toolbar,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  People,
  Block,
  CheckCircle,
  Visibility,
  Edit,
  Search,
  FilterList,
  Refresh,
  Add,
  Remove,
  AccountCircle,
  Email,
  Phone,
  LocationOn,
  CalendarToday,
  MonetizationOn,
  TrendingUp,
  Warning,
  Close,
  MoreVert,
  KeyboardArrowDown,
  KeyboardArrowUp,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  StatsCard,
  ViewUserPopup,
} from '@/components';
import { 
  UserProfile,
  getUsersWithPagination,
  blockUser,
  updateUserBalance,
  getUserStats,
  addBonusWithHistory,
  addSalaryWithHistory,
  updateDirectIndirectReferralEarning,
  getUserBonusHistory,
  findUsersByParentId,
} from '@/lib/firebase-utils';

interface UserStats {
  totalUsers: number;
  activeUsers: number;
  blockedUsers: number;
  totalEarnings: number;
}

export default function UserManagementPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const { user, userProfile } = useFirebase();
  
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<UserStats>({
    totalUsers: 0,
    activeUsers: 0,
    blockedUsers: 0,
    totalEarnings: 0,
  });
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [lastDoc, setLastDoc] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'new' | 'active'>('all');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [showBlockDialog, setShowBlockDialog] = useState(false);
  const [showBalanceDialog, setShowBalanceDialog] = useState(false);
  const [showBonusDialog, setShowBonusDialog] = useState(false);
  const [showSalaryDialog, setShowSalaryDialog] = useState(false);
  const [newBalance, setNewBalance] = useState('');
  const [bonusAmount, setBonusAmount] = useState('');
  const [bonusReason, setBonusReason] = useState('');
  const [showReferralDialog, setShowReferralDialog] = useState(false);
  const [refAmount, setRefAmount] = useState('');
  const [refReason, setRefReason] = useState('');
  const [refType, setRefType] = useState<'direct' | 'indirect'>('direct');
  const [refOperation, setRefOperation] = useState<'add' | 'remove'>('add');
  const [isUpdatingRef, setIsUpdatingRef] = useState(false);
  const [salaryAmount, setSalaryAmount] = useState('');
  const [salaryReason, setSalaryReason] = useState('');
  const [isBlocking, setIsBlocking] = useState(false);
  const [isUpdatingBalance, setIsUpdatingBalance] = useState(false);
  const [isAddingBonus, setIsAddingBonus] = useState(false);
  const [isAddingSalary, setIsAddingSalary] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [referrals, setReferrals] = useState<UserProfile[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [showReferrals, setShowReferrals] = useState(false);

  // Check if user is admin
  useEffect(() => {
    if (user && userProfile) {
      if (userProfile.role !== 'admin') {
        router.push('/dashboard');
      }
    } else if (user && !userProfile) {
      return;
    } else {
      router.push('/');
    }
  }, [user, userProfile, router]);

  // Load initial data
  useEffect(() => {
    if (userProfile?.role === 'admin') {
      loadStats();
      loadUsers();
    }
  }, [userProfile]);

  const loadStats = async () => {
    try {
      const userStats = await getUserStats();
      setStats(userStats);
    } catch (error) {
      console.error('Error loading user stats:', error);
    }
  };

  const loadUsers = useCallback(async (reset = false) => {
    if (userProfile?.role !== 'admin') return;
    
    setLoading(true);
    try {
      const result = await getUsersWithPagination(20, reset ? null : lastDoc, searchTerm);
      
      if (reset) {
        setUsers(result.users);
        setCurrentPage(1);
      } else {
        // Prevent duplicate users by checking UIDs
        setUsers(prev => {
          const existingUids = new Set(prev.map(user => user.uid));
          const newUsers = result.users.filter(user => !existingUids.has(user.uid));
          return [...prev, ...newUsers];
        });
      }
      
      setLastDoc(result.lastDoc);
      setHasMore(result.hasMore);
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setLoading(false);
    }
  }, [userProfile?.role, lastDoc, searchTerm]);

  const handleLoadMore = () => {
    if (hasMore && !loading) {
      loadUsers();
    }
  };

  const handleRefresh = () => {
    setLastDoc(null);
    setCurrentPage(1);
    setHasMore(true);
    loadUsers(true);
    loadStats();
  };

  const handleUserDetails = (user: UserProfile) => {
    setSelectedUser(user);
    setShowUserDetails(true);
  };

  const handleBlockUser = (user: UserProfile) => {
    setSelectedUser(user);
    setShowBlockDialog(true);
  };

  const handleUpdateBalance = (user: UserProfile) => {
    setSelectedUser(user);
    setNewBalance(user.balance.toString());
    setShowBalanceDialog(true);
  };

  const handleAddBonus = (user: UserProfile) => {
    setSelectedUser(user);
    setBonusAmount('');
    setBonusReason('');
    setShowBonusDialog(true);
  };

  const handleUpdateReferral = (user: UserProfile) => {
    setSelectedUser(user);
    setRefAmount('');
    setRefReason('');
    setRefType('direct');
    setRefOperation('add');
    setShowReferralDialog(true);
  };

  const handleAddSalary = (user: UserProfile) => {
    setSelectedUser(user);
    setSalaryAmount('');
    setSalaryReason('');
    setShowSalaryDialog(true);
  };

  const confirmUpdateReferral = async () => {
    if (!selectedUser || !refAmount) return;
    const amount = parseFloat(refAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid amount');
      return;
    }

    const signedAmount = refOperation === 'add' ? amount : -amount;
    setIsUpdatingRef(true);
    try {
      const updates: any = { balance: signedAmount, totalEarnings: signedAmount };
      if (refType === 'direct') {
        updates.directReferralEarning = signedAmount;
      } else {
        updates.indirectReferralEarning = signedAmount;
      }
      await updateDirectIndirectReferralEarning(selectedUser.uid, updates);

      setUsers(prev => prev.map(user =>
        user.uid === selectedUser.uid
          ? {
              ...user,
              balance: user.balance + signedAmount,
              totalEarnings: user.totalEarnings + signedAmount,
              directReferralEarning: refType === 'direct' ? user.directReferralEarning + signedAmount : user.directReferralEarning,
              indirectReferralEarning: refType === 'indirect' ? user.indirectReferralEarning + signedAmount : user.indirectReferralEarning,
            }
          : user
      ));

      setShowReferralDialog(false);
      setSelectedUser(null);
      setRefAmount('');
      setRefReason('');
    } catch (error) {
      console.error('Error updating referral earning:', error);
    } finally {
      setIsUpdatingRef(false);
    }
  };

  const confirmBlockUser = async () => {
    if (!selectedUser) return;
    
    setIsBlocking(true);
    try {
      await blockUser(selectedUser.uid, !selectedUser.isBlocked);
      
      // Update local state
      setUsers(prev => prev.map(user => 
        user.uid === selectedUser.uid 
          ? { ...user, isBlocked: !user.isBlocked }
          : user
      ));
      
      // Reload stats
      await loadStats();
      
      setShowBlockDialog(false);
      setSelectedUser(null);
    } catch (error) {
      console.error('Error blocking user:', error);
    } finally {
      setIsBlocking(false);
    }
  };

  const confirmUpdateBalance = async () => {
    if (!selectedUser || !newBalance) return;
    
    const balance = parseFloat(newBalance);
    if (isNaN(balance) || balance < 0) {
      alert('Please enter a valid balance amount');
      return;
    }
    
    setIsUpdatingBalance(true);
    try {
      await updateUserBalance(selectedUser.uid, balance);
      
      // Update local state
      setUsers(prev => prev.map(user => 
        user.uid === selectedUser.uid 
          ? { ...user, balance }
          : user
      ));
      
      setShowBalanceDialog(false);
      setSelectedUser(null);
      setNewBalance('');
    } catch (error) {
      console.error('Error updating balance:', error);
    } finally {
      setIsUpdatingBalance(false);
    }
  };

  const confirmAddBonus = async () => {
    if (!selectedUser || !bonusAmount) return;
    
    const amount = parseFloat(bonusAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid bonus amount');
      return;
    }
    
    setIsAddingBonus(true);
    try {
      await addBonusWithHistory(
        selectedUser.uid, 
        amount, 
        userProfile?.email || 'admin',
        bonusReason || 'Admin bonus'
      );
      
      // Update local state
      setUsers(prev => prev.map(user => 
        user.uid === selectedUser.uid 
          ? { 
              ...user, 
              bonus: (user.bonus || 0) + amount,
              totalEarnings: user.totalEarnings + amount,
              balance: user.balance + amount
            }
          : user
      ));
      
      setShowBonusDialog(false);
      setSelectedUser(null);
      setBonusAmount('');
      setBonusReason('');
    } catch (error) {
      console.error('Error adding bonus:', error);
    } finally {
      setIsAddingBonus(false);
    }
  };

  const confirmAddSalary = async () => {
    if (!selectedUser || !salaryAmount) return;
    const amount = parseFloat(salaryAmount);
    if (isNaN(amount) || amount <= 0) {
      alert('Please enter a valid salary amount');
      return;
    }
    setIsAddingSalary(true);
    try {
      await addSalaryWithHistory(
        selectedUser.uid,
        amount,
        userProfile?.email || 'admin',
        salaryReason || 'Admin salary'
      );

      setUsers(prev => prev.map(user =>
        user.uid === selectedUser.uid
          ? {
              ...user,
              salaryProgram: (user as any).salaryProgram ? (user as any).salaryProgram + amount : amount,
              totalEarnings: user.totalEarnings + amount,
              balance: user.balance + amount,
            }
          : user
      ));

      setShowSalaryDialog(false);
      setSelectedUser(null);
      setSalaryAmount('');
      setSalaryReason('');
    } catch (error) {
      console.error('Error adding salary:', error);
    } finally {
      setIsAddingSalary(false);
    }
  };

  const loadReferrals = async (userId: string) => {
    setReferralsLoading(true);
    try {
      const userReferrals = await findUsersByParentId(userId);
      setReferrals(userReferrals);
      setShowReferrals(true);
    } catch (error) {
      console.error('Error loading referrals:', error);
    } finally {
      setReferralsLoading(false);
    }
  };

  // Handle search with debouncing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchTerm.trim()) {
        setIsSearching(true);
        setLastDoc(null);
        setCurrentPage(1);
        setHasMore(true);
        loadUsers(true).finally(() => setIsSearching(false));
      } else if (searchTerm === '') {
        // Reset to show all users when search is cleared
        setLastDoc(null);
        setCurrentPage(1);
        setHasMore(true);
        loadUsers(true);
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Handle filter changes
  useEffect(() => {
    // Reset pagination when filter changes
    setLastDoc(null);
    setCurrentPage(1);
    setHasMore(true);
    // Note: We don't need to reload users from server as filtering is done client-side
  }, [userFilter]);

  const filteredUsers = users.filter(user => {
    // Apply user filter
    switch (userFilter) {
      case 'new':
        return user.newUser === true;
      case 'active':
        return !user.isBlocked && user.newUser !== true;
      case 'all':
      default:
        return true;
    }
  });

  const formatDate = (timestamp: any) => {
    if (!timestamp) return 'N/A';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount: number) => {
    try{
      return `Rs. ${amount.toLocaleString()}`;
    }catch(error){
      console.error('Error formatting currency:', error);
      return `Rs. ${amount}`;
    }
  };

  if (!user || userProfile?.role !== 'admin') {
    return null;
  }

  return (
    <PageLayout 
      title="User Management"
      containerSx={{ 
        alignItems: 'flex-start', 
        justifyContent: 'flex-start',
        py: 6,
      }}
    >
      <Box sx={{ width: '100%' }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 6 }}>
          <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
            User Management
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Manage user accounts, view details, and control access
          </Typography>
        </Box>

        {/* Stats Cards */}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 3, mb: 4 }}>
          <StatsCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<People />}
            color="primary"
          />
          <StatsCard
            title="Active Users"
            value={stats.activeUsers}
            icon={<CheckCircle />}
            color="success"
          />
          <StatsCard
            title="Blocked Users"
            value={stats.blockedUsers}
            icon={<Block />}
            color="error"
          />
          <StatsCard
            title="Total Earnings"
            value={formatCurrency(stats.totalEarnings)}
            icon={<MonetizationOn />}
            color="warning"
          />
        </Box>

        {/* Search and Actions */}
        <Box sx={{ display: 'flex', gap: 2, mb: 4, flexWrap: 'wrap', alignItems: 'center' }}>
          <TextField
            placeholder="Search users by email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            sx={{ flex: 1, minWidth: 250 }}
            InputProps={{
              startAdornment: <Search sx={{ mr: 1, color: 'text.secondary' }} />,
              endAdornment: isSearching ? <CircularProgress size={20} /> : null,
            }}
          />
          <FormControl sx={{ minWidth: 150 }}>
            <InputLabel>Filter Users</InputLabel>
            <Select
              value={userFilter}
              label="Filter Users"
              onChange={(e) => setUserFilter(e.target.value as 'all' | 'new' | 'active')}
            >
              <MenuItem value="all">All Users</MenuItem>
              <MenuItem value="new">New Users</MenuItem>
              <MenuItem value="active">Active Users</MenuItem>
            </Select>
          </FormControl>
          <Button
            variant="outlined"
            startIcon={<Refresh />}
            onClick={handleRefresh}
            disabled={loading}
          >
            Refresh
          </Button>
        </Box>

        {/* Filter Status */}
        <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography variant="body2" color="text.secondary">
            Showing {filteredUsers.length} of {users.length} users
          </Typography>
          {userFilter !== 'all' && (
            <Chip
              label={`Filter: ${userFilter === 'new' ? 'New Users' : 'Active Users'}`}
              size="small"
              color="primary"
              variant="outlined"
              onDelete={() => setUserFilter('all')}
            />
          )}
        </Box>

        {/* Users List */}
        <Box>
          {filteredUsers.length === 0 && !loading ? (
            <Card sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="h6" color="text.secondary">
                No users found
              </Typography>
            </Card>
          ) : (
            <>
              {filteredUsers.map((user, index) => (
                <Card
                  key={`user-${user.uid}-${index}-${user.createdAt?.toMillis?.() || Date.now()}`}
                  sx={{
                    mb: 2,
                    border: `1px solid ${user.isBlocked ? theme.palette.error.main : theme.palette.divider}`,
                    backgroundColor: user.isBlocked ? `${theme.palette.error.main}10` : 'background.paper',
                    '&:hover': {
                      boxShadow: theme.shadows[8],
                      transform: 'translateY(-2px)',
                    },
                    transition: 'all 0.3s ease',
                  }}
                >
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Avatar
                          sx={{
                            width: 48,
                            height: 48,
                            bgcolor: user.isBlocked ? 'error.main' : 'primary.main',
                          }}
                        >
                          {user.displayName?.[0] || user.email[0].toUpperCase()}
                        </Avatar>
                        <Box>
                          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                            {user.displayName || 'No Name'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {user.email}
                          </Typography>
                          <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                            <Chip
                              label={user.role}
                              size="small"
                              color={user.role === 'admin' ? 'error' : 'primary'}
                              variant="outlined"
                            />
                            <Chip
                              label={user.newUser ? 'New User' : 'Active'}
                              size="small"
                              color={user.newUser ? 'error' : 'success'}
                            />
                          </Box>
                        </Box>
                      </Box>
                      
                      <Box sx={{ display: 'flex', gap: 1 }}>
                        <Tooltip title="View Details">
                          <IconButton
                            onClick={() => handleUserDetails(user)}
                            size="small"
                            color="primary"
                          >
                            <Visibility />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title={user.isBlocked ? 'Unblock User' : 'Block User'}>
                          <IconButton
                            onClick={() => handleBlockUser(user)}
                            size="small"
                            color={user.isBlocked ? 'success' : 'error'}
                          >
                            {user.isBlocked ? <CheckCircle /> : <Block />}
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Balance">
                          <IconButton
                            onClick={() => handleUpdateBalance(user)}
                            size="small"
                            color="warning"
                          >
                            <Edit />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Bonus">
                          <IconButton
                            onClick={() => handleAddBonus(user)}
                            size="small"
                            color="success"
                          >
                            <Add />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Add Salary">
                          <IconButton
                            onClick={() => handleAddSalary(user)}
                            size="small"
                            color="success"
                          >
                            <Add />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Update Referral Earning">
                          <IconButton
                            onClick={() => handleUpdateReferral(user)}
                            size="small"
                            color="primary"
                          >
                            <Edit />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </Box>

                    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(5, 1fr)' }, gap: 2 }}>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Balance</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                          {formatCurrency(user.balance)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Total Earnings</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                          {formatCurrency(user.totalEarnings)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Bonus</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                          {formatCurrency(user.bonus || 0)}
                        </Typography>
                      </Box>
                      <Box>
                        <Typography variant="caption" color="text.secondary">Ads Watched</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                          {user.adsWatched}
                        </Typography>
                      </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Joined</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {formatDate(user.createdAt)}
                          </Typography>
                        </Box>
                        <Box>
                          <Typography variant="caption" color="text.secondary">Salary Program</Typography>
                          <Typography variant="body2" sx={{ fontWeight: 'bold' }}>
                            {formatCurrency(user.salaryProgram || 0)}
                          </Typography>
                        </Box>

                    </Box>

                    {user.referralCode && (
                      <Box sx={{ mt: 2, pt: 2, borderTop: `1px solid ${theme.palette.divider}` }}>
                        <Typography variant="caption" color="text.secondary">Referral Code</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 'bold', fontFamily: 'monospace' }}>
                          {user.referralCode}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}
              
              {hasMore && (
                <Box sx={{ textAlign: 'center', mt: 3 }}>
                  <Button
                    variant="outlined"
                    onClick={handleLoadMore}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : null}
                  >
                    {loading ? 'Loading...' : 'Load More Users'}
                  </Button>
                </Box>
              )}
            </>
          )}
        </Box>

        {/* Enhanced User Details Popup */}
        <ViewUserPopup
          open={showUserDetails}
          onClose={() => setShowUserDetails(false)}
          user={selectedUser}
          onBlockUser={handleBlockUser}
          onUpdateBalance={handleUpdateBalance}
          onAddBonus={handleAddBonus}
          onAddSalary={handleAddSalary}
          onUpdateReferral={handleUpdateReferral}
        />

        {/* Block User Dialog */}
        <Dialog
          open={showBlockDialog}
          onClose={() => setShowBlockDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {selectedUser?.isBlocked ? 'Unblock User' : 'Block User'}
          </DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Are you sure you want to {selectedUser?.isBlocked ? 'unblock' : 'block'} 
              <strong> {selectedUser?.displayName || selectedUser?.email}</strong>?
            </Typography>
            {selectedUser?.isBlocked ? (
              <Alert severity="info">
                Unblocking will allow this user to access the platform again.
              </Alert>
            ) : (
              <Alert severity="warning">
                Blocking will prevent this user from accessing the platform.
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowBlockDialog(false)}>Cancel</Button>
            <Button
              onClick={confirmBlockUser}
              color={selectedUser?.isBlocked ? 'success' : 'error'}
              variant="contained"
              disabled={isBlocking}
            >
              {isBlocking ? <CircularProgress size={20} /> : (selectedUser?.isBlocked ? 'Unblock' : 'Block')}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Update Referral Earning Dialog */}
        <Dialog
          open={showReferralDialog}
          onClose={() => setShowReferralDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Update Referral Earning</DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Update {refType === 'direct' ? 'Direct' : 'Indirect'} referral earning for <strong>{selectedUser?.displayName || selectedUser?.email}</strong>
            </Typography>

            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: 2 }}>
              <FormControl fullWidth>
                <InputLabel>Type</InputLabel>
                <Select
                  value={refType}
                  label="Type"
                  onChange={(e) => setRefType(e.target.value as 'direct' | 'indirect')}
                >
                  <MenuItem value="direct">Direct Referral</MenuItem>
                  <MenuItem value="indirect">Indirect Referral</MenuItem>
                </Select>
              </FormControl>

              <FormControl fullWidth>
                <InputLabel>Operation</InputLabel>
                <Select
                  value={refOperation}
                  label="Operation"
                  onChange={(e) => setRefOperation(e.target.value as 'add' | 'remove')}
                >
                  <MenuItem value="add">Add</MenuItem>
                  <MenuItem value="remove">Remove</MenuItem>
                </Select>
              </FormControl>
            </Box>

            <TextField
              fullWidth
              label="Amount (Rs.)"
              type="number"
              value={refAmount}
              onChange={(e) => setRefAmount(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
              }}
              sx={{ mt: 2 }}
            />

            <TextField
              fullWidth
              label="Reason (Optional)"
              value={refReason}
              onChange={(e) => setRefReason(e.target.value)}
              placeholder="e.g., Adjustment, Correction, Promotion, etc."
              sx={{ mt: 2 }}
            />

            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Current Stats:</strong><br />
                Balance: {formatCurrency(selectedUser?.balance || 0)}<br />
                Total Earnings: {formatCurrency(selectedUser?.totalEarnings || 0)}<br />
                Direct Referral: {formatCurrency(selectedUser?.directReferralEarning || 0)}<br />
                Indirect Referral: {formatCurrency(selectedUser?.indirectReferralEarning || 0)}
              </Typography>
            </Alert>
            <Alert severity="warning" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Note:</strong> This will also adjust user's balance and total earnings.
              </Typography>
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowReferralDialog(false)}>Cancel</Button>
            <Button
              onClick={confirmUpdateReferral}
              color="primary"
              variant="contained"
              disabled={isUpdatingRef || !refAmount}
            >
              {isUpdatingRef ? <CircularProgress size={20} /> : `${refOperation === 'add' ? 'Add' : 'Remove'} Earning`}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Add Salary Dialog */}
        <Dialog
          open={showSalaryDialog}
          onClose={() => setShowSalaryDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add Salary to User</DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Add salary for <strong>{selectedUser?.displayName || selectedUser?.email}</strong>
            </Typography>
            <TextField
              fullWidth
              label="Salary Amount (Rs.)"
              type="number"
              value={salaryAmount}
              onChange={(e) => setSalaryAmount(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
              }}
              sx={{ mt: 2 }}
            />
            <TextField
              fullWidth
              label="Reason (Optional)"
              value={salaryReason}
              onChange={(e) => setSalaryReason(e.target.value)}
              placeholder="e.g., Monthly salary, Milestone, etc."
              sx={{ mt: 2 }}
            />
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Current Stats:</strong><br />
                Balance: {formatCurrency(selectedUser?.balance || 0)}<br />
                Total Earnings: {formatCurrency(selectedUser?.totalEarnings || 0)}<br />
                Salary (to date): {formatCurrency(((selectedUser as any)?.salaryProgram) || 0)}
              </Typography>
            </Alert>
            <Alert severity="warning" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Note:</strong> Salary will be added to balance and total earnings.
              </Typography>
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowSalaryDialog(false)}>Cancel</Button>
            <Button
              onClick={confirmAddSalary}
              color="success"
              variant="contained"
              disabled={isAddingSalary || !salaryAmount}
            >
              {isAddingSalary ? <CircularProgress size={20} /> : 'Add Salary'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Update Balance Dialog */}
        <Dialog
          open={showBalanceDialog}
          onClose={() => setShowBalanceDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Update User Balance</DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Update balance for <strong>{selectedUser?.displayName || selectedUser?.email}</strong>
            </Typography>
            <TextField
              fullWidth
              label="New Balance (Rs.)"
              type="number"
              value={newBalance}
              onChange={(e) => setNewBalance(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
              }}
              sx={{ mt: 2 }}
            />
            <Alert severity="info" sx={{ mt: 2 }}>
              Current balance: {formatCurrency(selectedUser?.balance || 0)}
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowBalanceDialog(false)}>Cancel</Button>
            <Button
              onClick={confirmUpdateBalance}
              color="primary"
              variant="contained"
              disabled={isUpdatingBalance || !newBalance}
            >
              {isUpdatingBalance ? <CircularProgress size={20} /> : 'Update Balance'}
            </Button>
          </DialogActions>
        </Dialog>

        {/* Add Bonus Dialog */}
        <Dialog
          open={showBonusDialog}
          onClose={() => setShowBonusDialog(false)}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>Add Bonus to User</DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ mb: 2 }}>
              Add bonus for <strong>{selectedUser?.displayName || selectedUser?.email}</strong>
            </Typography>
            <TextField
              fullWidth
              label="Bonus Amount (Rs.)"
              type="number"
              value={bonusAmount}
              onChange={(e) => setBonusAmount(e.target.value)}
              InputProps={{
                startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
              }}
              sx={{ mt: 2 }}
            />
            <TextField
              fullWidth
              label="Reason (Optional)"
              value={bonusReason}
              onChange={(e) => setBonusReason(e.target.value)}
              placeholder="e.g., Performance bonus, Referral reward, etc."
              sx={{ mt: 2 }}
            />
            <Alert severity="info" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Current Stats:</strong><br />
                Balance: {formatCurrency(selectedUser?.balance || 0)}<br />
                Total Earnings: {formatCurrency(selectedUser?.totalEarnings || 0)}<br />
                Current Bonus: {formatCurrency(selectedUser?.bonus || 0)}
              </Typography>
            </Alert>
            <Alert severity="warning" sx={{ mt: 2 }}>
              <Typography variant="body2">
                <strong>Note:</strong> Bonus will be added to balance, total earnings, and bonus amount.
              </Typography>
            </Alert>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setShowBonusDialog(false)}>Cancel</Button>
            <Button
              onClick={confirmAddBonus}
              color="success"
              variant="contained"
              disabled={isAddingBonus || !bonusAmount}
            >
              {isAddingBonus ? <CircularProgress size={20} /> : 'Add Bonus'}
            </Button>
          </DialogActions>
        </Dialog>
      </Box>
    </PageLayout>
  );
}
