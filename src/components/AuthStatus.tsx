'use client';

import { useFirebase } from '@/contexts/FirebaseContext';
import { signOutUser } from '@/lib/firebase-utils';
import { Box, Typography, Button, Chip, CircularProgress } from '@mui/material';
import { AccountCircle, Logout } from '@mui/icons-material';

export const AuthStatus = () => {
  const { user, userProfile, loading } = useFirebase();

  const handleSignOut = async () => {
    try {
      await signOutUser();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <CircularProgress size={20} />
        <Typography variant="body2" color="text.secondary">
          Loading...
        </Typography>
      </Box>
    );
  }

  if (!user) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Typography variant="body2" color="text.secondary">
          Not signed in
        </Typography>
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <AccountCircle sx={{ color: 'primary.main' }} />
      <Box>
        <Typography variant="body2" sx={{ fontWeight: 'medium' }}>
          {user.email}
        </Typography>
        {userProfile && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 0.5 }}>
            <Chip 
              label={userProfile.role} 
              size="small" 
              color={userProfile.role === 'admin' ? 'error' : 'primary'}
              variant="outlined"
            />
            <Typography variant="caption" color="text.secondary">
              Balance: ${userProfile.balance.toFixed(2)}
            </Typography>
          </Box>
        )}
      </Box>
      <Button
        size="small"
        startIcon={<Logout />}
        onClick={handleSignOut}
        variant="outlined"
        color="inherit"
      >
        Sign Out
      </Button>
    </Box>
  );
};
