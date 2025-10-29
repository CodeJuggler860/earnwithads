'use client';

import { useState, useEffect } from 'react';
import {
  Box,
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Divider,
  useTheme,
  useMediaQuery,
  Button,
} from '@mui/material';
import {
  Brightness4,
  Brightness7,
  Logout,
  Menu as MenuIcon,
  AccountCircle,
} from '@mui/icons-material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFirebase } from '@/contexts/FirebaseContext';
import { signOutUser, getWhatsAppConfig } from '@/lib/firebase-utils';
import { useTheme as useCustomTheme } from '../ThemeProvider';

interface AppHeaderProps {
  title?: string;
  logo?: string;
  showThemeToggle?: boolean;
  showSignOut?: boolean;
}

export default function AppHeader({
  title = 'Earn with Ads',
  logo = 'E',
  showThemeToggle = true,
  showSignOut = true,
}: AppHeaderProps) {
  const router = useRouter();
  const { user, userProfile } = useFirebase();
  const { theme, toggleTheme } = useCustomTheme();
  const muiTheme = useTheme();
  const isMobile = useMediaQuery(muiTheme.breakpoints.down('sm'));
  
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);
  const [whatsappConfig, setWhatsappConfig] = useState<any>(null);

  useEffect(() => {
    const loadWhatsAppConfig = async () => {
      try {
        const config = await getWhatsAppConfig();
        setWhatsappConfig(config);
      } catch (error) {
        console.error('Error loading WhatsApp config:', error);
      }
    };
    loadWhatsAppConfig();
  }, []);

  const handleProfileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMobileMenuAnchor(null);
  };

  const handleSignOut = async () => {
    try {
      await signOutUser();
      router.push('/auth');
    } catch (error) {
      console.error('Error signing out:', error);
    }
    handleMenuClose();
  };
  const handleJoinGroup = () => {
    if (whatsappConfig?.groupLink) {
      window.open(whatsappConfig.groupLink, '_blank');
    }
  };
  const handleInviteFriends = () => {
    if (!userProfile?.referralCode) {
      console.error('No referral code available');
      return;
    }
    
    const shareText = `🎯 Join me and start earning by watching ads and videos! Use my referral code: ${userProfile.referralCode}`;
    const shareUrl = `${window.location.origin}/auth?code=${userProfile.referralCode}`;
    const fullShareText = `${shareText}\n\n${shareUrl}`;
    
    // Check if Web Share API is available and supported
    if (navigator.share && navigator.canShare) {
      const shareData = {
        title: 'Earn with Ads - Start Earning Today!',
        text: shareText,
        url: shareUrl,
      };
      
      // Check if the share data can be shared
      if (navigator.canShare(shareData)) {
        navigator.share(shareData)
          .then(() => {
            console.log('Successfully shared');
          })
          .catch((error) => {
            console.error('Error sharing:', error);
            // Fallback to clipboard if sharing fails
            copyToClipboard(shareUrl);
          });
      } else {
        // Fallback to clipboard if canShare returns false
        copyToClipboard(shareUrl);
      }
    } else {
      // Fallback to clipboard for browsers that don't support Web Share API
      copyToClipboard(shareUrl);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        // Use modern clipboard API
        await navigator.clipboard.writeText(text);
        showCopySuccess();
      } else {
        // Fallback for older browsers or non-secure contexts
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        
        try {
          document.execCommand('copy');
          showCopySuccess();
        } catch (err) {
          console.error('Failed to copy: ', err);
          showCopyError();
        } finally {
          document.body.removeChild(textArea);
        }
      }
    } catch (err) {
      console.error('Failed to copy: ', err);
      showCopyError();
    }
  };

  const showCopySuccess = () => {
    // Create a temporary success message
    const successDiv = document.createElement('div');
    successDiv.textContent = '✅ Invite link copied to clipboard!';
    successDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #10b981;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      z-index: 9999;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease;
    `;
    
    // Add animation styles
    const style = document.createElement('style');
    style.textContent = `
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    document.body.appendChild(successDiv);
    
    // Remove after 3 seconds
    setTimeout(() => {
      if (document.body.contains(successDiv)) {
        document.body.removeChild(successDiv);
      }
      if (document.head.contains(style)) {
        document.head.removeChild(style);
      }
    }, 3000);
  };

  const showCopyError = () => {
    // Create a temporary error message
    const errorDiv = document.createElement('div');
    errorDiv.textContent = '❌ Failed to copy. Please try again.';
    errorDiv.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: #ef4444;
      color: white;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      z-index: 9999;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(errorDiv);
    
    // Remove after 3 seconds
    setTimeout(() => {
      if (document.body.contains(errorDiv)) {
        document.body.removeChild(errorDiv);
      }
    }, 3000);
  };
  const isMenuOpen = Boolean(anchorEl);
  const isMobileMenuOpen = Boolean(mobileMenuAnchor);

  const renderLogo = () => (
    <Link href="/dashboard" style={{ textDecoration: 'none', color: 'inherit' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box
          sx={{
            width: 48,
            height: 48,
            background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(59, 130, 246, 0.3)',
            transition: 'all 0.3s ease',
            '&:hover': {
              transform: 'translateY(-2px)',
              boxShadow: '0 8px 25px rgba(59, 130, 246, 0.4)',
            },
          }}
        >
          <Typography 
            variant="h6" 
            sx={{ 
              color: 'white', 
              fontWeight: 'bold',
              fontSize: '1.25rem',
            }}
          >
            {logo}
          </Typography>
        </Box>
        
        {!isMobile && (
          <Box>
            <Typography
              variant="h5"
              sx={{
                fontWeight: '800',
                color: 'text.primary',
                letterSpacing: '-0.5px',
              }}
            >
              {title}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                color: 'text.secondary',
                fontWeight: '500',
                letterSpacing: '0.5px',
                textTransform: 'uppercase',
              }}
            >
              Watch • Earn • Grow
            </Typography>
          </Box>
        )}
      </Box>
    </Link>
  );

  const renderThemeToggle = () => (
    <IconButton
      onClick={toggleTheme}
      sx={{
        color: 'text.primary',
        backgroundColor: 'action.hover',
        borderRadius: '12px',
        width: 44,
        height: 44,
        border: '1px solid',
        borderColor: 'divider',
        '&:hover': {
          backgroundColor: 'action.selected',
          transform: 'scale(1.05)',
        },
        transition: 'all 0.2s ease',
      }}
    >
      {theme === 'light' ? <Brightness4 /> : <Brightness7 />}
    </IconButton>
  );

  const renderDesktopActions = () => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {showThemeToggle && renderThemeToggle()}
      
      {showSignOut && user && (
        <>
          <Button
            onClick={handleProfileMenuOpen}
            sx={{
              color: 'text.primary',
              backgroundColor: 'action.hover',
              borderRadius: '12px',
              border: '1px solid',
              borderColor: 'divider',
              px: 2,
              py: 1,
              textTransform: 'none',
              fontWeight: '600',
              '&:hover': {
                backgroundColor: 'action.selected',
                transform: 'scale(1.02)',
              },
              transition: 'all 0.2s ease',
            }}
            startIcon={
              <Avatar
                sx={{
                  width: 28,
                  height: 28,
                  fontSize: '0.875rem',
                  fontWeight: 'bold',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                }}
              >
                {userProfile?.displayName?.[0] || user.email?.[0] || 'U'}
              </Avatar>
            }
          >
            {userProfile?.displayName || user.email?.split('@')[0] || 'User'}
          </Button>
          
          <Menu
            anchorEl={anchorEl}
            open={isMenuOpen}
            onClose={handleMenuClose}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 220,
                backgroundColor: 'background.paper',
                borderRadius: '16px',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                overflow: 'hidden',
              },
            }}
          >
            <Box sx={{ p: 2, backgroundColor: 'action.hover' }}>
              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                {userProfile?.displayName || 'User'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {user.email}
              </Typography>
            </Box>
            <Divider />
           { userProfile?.role !='admin' && <MenuItem
              onClick={handleInviteFriends}
            >              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                  Invite Friends
                </Typography>
           
            </MenuItem>}
            { userProfile?.role !='admin' && <MenuItem
              onClick={handleJoinGroup}
            >              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                  Join Group
                </Typography>
           
            </MenuItem>}
            
            <MenuItem 
              onClick={handleSignOut} 
              sx={{ 
                color: 'error.main',
                fontWeight: '600',
                py: 1.5,
                '&:hover': {
                  backgroundColor: 'error.light',
                  color: 'error.contrastText',
                },
              }}
            >
              <Logout sx={{ mr: 1.5, fontSize: 20 }} />
              Sign Out
            </MenuItem>
          </Menu>
        </>
      )}
    </Box>
  );

  const renderMobileActions = () => (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      {showThemeToggle && renderThemeToggle()}
      
      {showSignOut && user && (
        <>
          <IconButton
            onClick={handleMobileMenuOpen}
            sx={{
              color: 'text.primary',
              backgroundColor: 'action.hover',
              borderRadius: '12px',
              width: 44,
              height: 44,
              border: '1px solid',
              borderColor: 'divider',
              '&:hover': {
                backgroundColor: 'action.selected',
              },
            }}
          >
            <MenuIcon />
          </IconButton>
          
          <Menu
            anchorEl={mobileMenuAnchor}
            open={isMobileMenuOpen}
            onClose={handleMenuClose}
            PaperProps={{
              sx: {
                mt: 1,
                minWidth: 220,
                backgroundColor: 'background.paper',
                borderRadius: '16px',
                border: '1px solid',
                borderColor: 'divider',
                boxShadow: '0 10px 40px rgba(0, 0, 0, 0.1)',
                overflow: 'hidden',
              },
            }}
          >
            <Box sx={{ p: 2, backgroundColor: 'action.hover' }}>
              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                {userProfile?.displayName || 'User'}
              </Typography>
              <Typography variant="caption" sx={{ color: 'text.secondary' }}>
                {user.email}
              </Typography>
            </Box>
            <Divider />
            {
              userProfile?.role !='admin' &&   <MenuItem
              onClick={handleInviteFriends}
            >              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                  Invite Friends
                </Typography>
           
            </MenuItem>
            }
               { userProfile?.role !='admin' && <MenuItem
              onClick={handleJoinGroup}
            >              <Typography variant="body2" sx={{ fontWeight: '600', color: 'text.primary' }}>
                  Join Group
                </Typography>
           
            </MenuItem>
            }
            <MenuItem 
              onClick={handleSignOut} 
              sx={{ 
                color: 'error.main',
                fontWeight: '600',
                py: 1.5,
                '&:hover': {
                  backgroundColor: 'error.light',
                  color: 'error.contrastText',
                },
              }}
            >
              <Logout sx={{ mr: 1.5, fontSize: 20 }} />
              Sign Out
            </MenuItem>
          </Menu>
        </>
      )}
    </Box>
  );

  return (
    <AppBar
      position="sticky"
      sx={{
        backgroundColor: 'background.paper',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid',
        borderColor: 'divider',
        boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)',
        '& .MuiToolbar-root': {
          minHeight: { xs: 70, sm: 80 },
          px: { xs: 2, sm: 3 },
        },
        zIndex: 1200,
      }}
      elevation={0}
    >
      <Toolbar sx={{ justifyContent: 'space-between' }}>
        {renderLogo()}
        
        {isMobile ? renderMobileActions() : renderDesktopActions()}
      </Toolbar>
    </AppBar>
  );

}
