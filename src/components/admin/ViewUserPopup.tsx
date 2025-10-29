'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Avatar,
  Chip,
  Grid,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  IconButton,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  LinearProgress,
  Tooltip,
  Badge,
  Paper,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Person,
  Email,
  LocationOn,
  CalendarToday,
  MonetizationOn,
  TrendingUp,
  PlayCircle,
  People,
  AccountBalance,
  Star,
  Block,
  CheckCircle,
  Edit,
  Add,
  Close,
  Timeline,
  Assessment,
  Share,
  Phone,
  Info,
  Warning,
  Security,
  History,
  AttachMoney,
  Visibility,
  MoneyOff,
} from '@mui/icons-material';
import { UserProfile, findUsersByParentId, getUserBonusHistory, getTotalWithdrawnAmount, getUserProfile, getPlanById } from '@/lib/firebase-utils';

interface ViewUserPopupProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  onBlockUser?: (user: UserProfile) => void;
  onUpdateBalance?: (user: UserProfile) => void;
  onAddBonus?: (user: UserProfile) => void;
  onAddSalary?: (user: UserProfile) => void;
  onUpdateReferral?: (user: UserProfile) => void;
  hideActions?: boolean;
}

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
      id={`user-tabpanel-${index}`}
      aria-labelledby={`user-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

export default function ViewUserPopup({
  open,
  onClose,
  user,
  onBlockUser,
  onUpdateBalance,
  onAddBonus,
  onAddSalary,
  onUpdateReferral,
  hideActions = false,
}: ViewUserPopupProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  
  const [tabValue, setTabValue] = useState(0);
  const [referrals, setReferrals] = useState<UserProfile[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(false);
  const [bonusHistory, setBonusHistory] = useState<any[]>([]);
  const [bonusHistoryLoading, setBonusHistoryLoading] = useState(false);
  const [totalWithdrawn, setTotalWithdrawn] = useState(0);
  const [parentName, setParentName] = useState<string>('');
  const [planTitle, setPlanTitle] = useState<string>('');
  const [metaLoading, setMetaLoading] = useState<boolean>(false);
  const [parentProfile, setParentProfile] = useState<UserProfile | null>(null);
  const [showParentPopup, setShowParentPopup] = useState<boolean>(false);

  useEffect(() => {
    if (open && user) {
      setTabValue(0);
      loadReferrals();
      loadBonusHistory();
      loadTotalWithdrawn();
      loadParentAndPlan();
    }
  }, [open, user]);

  const loadReferrals = async () => {
    if (!user) return;
    
    setReferralsLoading(true);
    try {
      const userReferrals = await findUsersByParentId(user.uid);
      setReferrals(userReferrals);
    } catch (error) {
      console.error('Error loading referrals:', error);
    } finally {
      setReferralsLoading(false);
    }
  };

  const loadParentAndPlan = async () => {
    if (!user) return;
    setMetaLoading(true);
    try {
      // Load parent name
      if (user.parentId) {
        const parent = await getUserProfile(user.parentId);
        if (parent) {
          setParentName(parent.displayName || parent.email || user.parentId);
          setParentProfile(parent);
        } else {
          setParentName(user.parentId);
          setParentProfile(null);
        }
      } else {
        setParentName('');
        setParentProfile(null);
      }

      // Load plan title
      if (user.planId) {
        const plan = await getPlanById(user.planId);
        if (plan) {
          setPlanTitle(plan.title);
        } else {
          setPlanTitle('');
        }
      } else {
        setPlanTitle('');
      }
    } catch (error) {
      console.error('Error loading parent/plan meta:', error);
    } finally {
      setMetaLoading(false);
    }
  };

  const loadBonusHistory = async () => {
    if (!user) return;
    
    setBonusHistoryLoading(true);
    try {
      const history = await getUserBonusHistory(user.uid);
      setBonusHistory(history);
    } catch (error) {
      console.error('Error loading bonus history:', error);
    } finally {
      setBonusHistoryLoading(false);
    }
  };

  const loadTotalWithdrawn = async () => {
    if (!user) return;
    
    try {
      const withdrawn = await getTotalWithdrawnAmount(user.uid);
      setTotalWithdrawn(withdrawn);
    } catch (error) {
      console.error('Error loading total withdrawn:', error);
    }
  };

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue);
  };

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
    try {
      return `Rs. ${amount.toLocaleString()}`;
    } catch (error) {
      console.error('Error formatting currency:', error);
      return `Rs. ${amount}`;
    }
  };

  const getStatusColor = (isBlocked: boolean | undefined) => {
    return isBlocked ? 'error' : 'success';
  };

  const getRoleColor = (role: string) => {
    return role === 'admin' ? 'error' : 'primary';
  };

  if (!user) return null;

  return (
    <>
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      fullScreen={isMobile}
      PaperProps={{
        sx: {
          borderRadius: isMobile ? 0 : 2,
          maxHeight: '90vh',
        },
      }}
    >
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              sx={{
                width: 56,
                height: 56,
                bgcolor: user.isBlocked ? 'error.main' : 'primary.main',
                fontSize: '1.5rem',
                fontWeight: 'bold',
              }}
            >
              {user.displayName?.[0] || user.email[0].toUpperCase()}
            </Avatar>
            <Box>
              <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                {user.displayName || 'No Name'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {user.email}
              </Typography>
              <Box sx={{ display: 'flex', gap: 1, mt: 0.5 }}>
                <Chip
                  label={user.role}
                  size="small"
                  color={getRoleColor(user.role)}
                  variant="outlined"
                />
                <Chip
                  label={user.newUser ? 'New User' : 'Active'}
                  size="small"
                  color={getStatusColor(!user.newUser)}
                />
              </Box>
            </Box>
          </Box>
          <IconButton onClick={onClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tabValue} onChange={handleTabChange} variant="scrollable" scrollButtons="auto">
            <Tab icon={<Person />} label="Overview" />
            <Tab icon={<MonetizationOn />} label="Financial" />
            <Tab icon={<People />} label="Referrals" />
            <Tab icon={<Timeline />} label="Activity" />
            <Tab icon={<History />} label="Bonus History" />
          </Tabs>
        </Box>

        {/* Overview Tab */}
        <TabPanel value={tabValue} index={0}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3 }}>
            {/* Basic Information */}
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                  Basic Information
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemIcon>
                      <Email color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Email" 
                      secondary={user.email} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Person color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Display Name" 
                      secondary={user.displayName || 'Not set'} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <LocationOn color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Country" 
                      secondary={user.country || 'Not specified'} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <CalendarToday color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Member Since" 
                      secondary={formatDate(user.createdAt)} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <People color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Parent" 
                      secondary={metaLoading ? 'Loading...' : (parentName || user.parentId || 'No referrer')} 
                    />
                    {parentProfile && (
                      <Button size="small" onClick={() => setShowParentPopup(true)}>
                        View
                      </Button>
                    )}
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Star color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Plan" 
                      secondary={metaLoading ? 'Loading...' : (planTitle || user.planId || 'No plan')} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Security color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Initial Payment ID" 
                      secondary={user.initialPaymentId || 'Not set'} 
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                  Quick Stats
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'primary.50', borderRadius: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {user.adsWatched}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Ads Watched
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'success.50', borderRadius: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                      {referrals.length}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Referrals
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'warning.50', borderRadius: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                      {user.planId || 'N/A'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Plan ID
                    </Typography>
                  </Box>
                  <Box sx={{ textAlign: 'center', p: 2, bgcolor: 'info.50', borderRadius: 2 }}>
                    <Typography variant="h4" sx={{ fontWeight: 'bold', color: 'info.main' }}>
                      {user.newUser ? 'Yes' : 'No'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      New User
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        {/* Financial Tab */}
        <TabPanel value={tabValue} index={1}>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3 }}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                    Current Balance
                  </Typography>
                  <Box sx={{ textAlign: 'center', p: 3 }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', color: 'primary.main', mb: 1 }}>
                      {formatCurrency(user.balance)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Available Balance
                    </Typography>
                  </Box>
                </CardContent>
              </Card>

              <Card variant="outlined">
                <CardContent>
                  <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                    Total Earnings
                  </Typography>
                  <Box sx={{ textAlign: 'center', p: 3 }}>
                    <Typography variant="h3" sx={{ fontWeight: 'bold', color: 'success.main', mb: 1 }}>
                      {formatCurrency(user.totalEarnings)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Lifetime Earnings
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Box>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                  Earnings Breakdown
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(5, 1fr)' }, gap: 2 }}>
                  <Box sx={{ p: 2, bgcolor: 'success.50', borderRadius: 2, textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'success.main' }}>
                      {formatCurrency(user.adsWatchEarning)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Ads Watch Earnings
                    </Typography>
                  </Box>
                  <Box sx={{ p: 2, bgcolor: 'primary.50', borderRadius: 2, textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                      {formatCurrency(user.directReferralEarning)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Direct Referral
                    </Typography>
                  </Box>
                  <Box sx={{ p: 2, bgcolor: 'warning.50', borderRadius: 2, textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'warning.main' }}>
                      {formatCurrency(user.indirectReferralEarning)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Indirect Referral
                    </Typography>
                  </Box>
                  <Box sx={{ p: 2, bgcolor: 'info.50', borderRadius: 2, textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'info.main' }}>
                      {formatCurrency(user.bonus || 0)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Bonus Amount
                    </Typography>
                  </Box>
                  <Box sx={{ p: 2, bgcolor: 'error.50', borderRadius: 2, textAlign: 'center' }}>
                    <Typography variant="h5" sx={{ fontWeight: 'bold', color: 'error.main' }}>
                      {formatCurrency(totalWithdrawn)}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Total Withdrawn
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        {/* Referrals Tab */}
        <TabPanel value={tabValue} index={2}>
          <Card variant="outlined">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                  Referral Network
                </Typography>
                <Badge badgeContent={referrals.length} color="primary">
                  <People color="primary" />
                </Badge>
                <Badge badgeContent={referrals.filter(referral => referral.newUser).length} color="primary">
                  <People color="error" />
                </Badge>
                <Badge badgeContent={referrals.filter(referral => !referral.newUser).length} color="primary">
                  <People color="success" />
                </Badge>
              </Box>
              
              {referralsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <CircularProgress />
                </Box>
              ) : referrals.length === 0 ? (
                <Alert severity="info">
                  This user has no referrals yet.
                </Alert>
              ) : (
                <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }, gap: 2 }}>
                  {referrals.map((referral, index) => (
                    <Paper key={referral.uid} sx={{ p: 2, border: 1, borderColor: 'divider' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.main' }}>
                          {referral.displayName?.[0] || referral.email[0].toUpperCase()}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography variant="subtitle2" noWrap>
                            {referral.displayName || 'No Name'}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" noWrap>
                            {referral.email}
                          </Typography>
                        </Box>
                      </Box>
                      <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
                        <Chip
                          label={referral.role}
                          size="small"
                          color={getRoleColor(referral.role)}
                          variant="outlined"
                        />
                        <Chip
                          label={referral.newUser ? 'New User' : 'Active'}
                          size="small"
                          color={getStatusColor(referral.newUser)}

                        />
                      </Box>
                      <Typography variant="caption" color="text.secondary">
                        Balance: {formatCurrency(referral.balance)}
                      </Typography>
                    </Paper>
                  ))}
                </Box>
              )}
            </CardContent>
          </Card>
        </TabPanel>

        {/* Activity Tab */}
        <TabPanel value={tabValue} index={3}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 3 }}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                  Activity Summary
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemIcon>
                      <PlayCircle color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Ads Watched" 
                      secondary={user.adsWatched} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <AttachMoney color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Earning Per Ad" 
                      secondary={formatCurrency(user.adsEarningPerAd || 0)} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <People color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Total Referrals" 
                      secondary={referrals.length} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <CalendarToday color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Last Updated" 
                      secondary={formatDate(user.updatedAt)} 
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>

            <Card variant="outlined">
              <CardContent>
                <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                  Referral Information
                </Typography>
                <List dense>
                  <ListItem>
                    <ListItemIcon>
                      <Share color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Referral Code" 
                      secondary={user.referralCode || 'Not generated'} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <Person color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Joined By Code" 
                      secondary={user.joinedByRefCode || 'Direct signup'} 
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemIcon>
                      <People color="primary" />
                    </ListItemIcon>
                    <ListItemText 
                      primary="Parent ID" 
                      secondary={user.parentId || 'No referrer'} 
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Card>
          </Box>
        </TabPanel>

        {/* Bonus History Tab */}
        <TabPanel value={tabValue} index={4}>
          <Card variant="outlined">
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                Bonus History
              </Typography>
              
              {bonusHistoryLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
                  <CircularProgress />
                </Box>
              ) : bonusHistory.length === 0 ? (
                <Alert severity="info">
                  No bonus history found for this user.
                </Alert>
              ) : (
                <List>
                  {bonusHistory.map((bonus, index) => (
                    <ListItem key={index} divider>
                      <ListItemIcon>
                        <Star color="warning" />
                      </ListItemIcon>
                      <ListItemText
                        primary={`${formatCurrency(bonus.amount)} - ${bonus.reason || 'No reason provided'}`}
                        secondary={`Added by ${bonus.addedBy} on ${formatDate(bonus.timestamp)}`}
                      />
                    </ListItem>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </TabPanel>
      </DialogContent>

      {!hideActions && (
        <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button onClick={onClose} variant="outlined">
          Close
        </Button>
        {onBlockUser && (
          <Button
            onClick={() => onBlockUser(user)}
            color={user.isBlocked ? 'success' : 'error'}
            variant="contained"
            startIcon={user.isBlocked ? <CheckCircle /> : <Block />}
          >
            {user.isBlocked ? 'Unblock User' : 'Block User'}
          </Button>
        )}
        {onUpdateBalance && (
          <Button
            onClick={() => onUpdateBalance(user)}
            color="warning"
            variant="contained"
            startIcon={<Edit />}
          >
            Update Balance
          </Button>
        )}
        {onAddBonus && (
          <Button
            onClick={() => onAddBonus(user)}
            color="success"
            variant="contained"
            startIcon={<Add />}
          >
            Add Bonus
          </Button>
        )}
        {onAddSalary && (
          <Button
            onClick={() => onAddSalary(user)}
            color="success"
            variant="contained"
            startIcon={<Add />}
          >
            Add Salary
          </Button>
        )}
        {onUpdateReferral && (
          <Button
            onClick={() => onUpdateReferral(user)}
            color="primary"
            variant="contained"
            startIcon={<Edit />}
          >
            Update Referral Earning
          </Button>
        )}
           
        </DialogActions>
      )}
    </Dialog>

    {/* Parent User Popup */}
    {parentProfile && (
      <ViewUserPopup
        open={showParentPopup}
        onClose={() => setShowParentPopup(false)}
        user={parentProfile}
       hideActions={true}
      />
    )}
    </>
  );
}
