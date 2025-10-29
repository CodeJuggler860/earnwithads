'use client';

import { useState, useEffect } from 'react';
import {
  Fab,
  Tooltip,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Box,
  Typography,
  Divider,
} from '@mui/material';
import {
  WhatsApp,
  Group,
  Chat,
  Close,
} from '@mui/icons-material';
import { getWhatsAppConfig, WhatsAppConfig } from '@/lib/firebase-utils';

export default function FloatingWhatsAppButton() {
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [config, setConfig] = useState<WhatsAppConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const open = Boolean(anchorEl);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    try {
      const whatsappConfig = await getWhatsAppConfig();
      setConfig(whatsappConfig);
    } catch (error) {
      console.error('Error loading WhatsApp config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleGroupClick = () => {
    if (config?.groupLink) {
      window.open(config.groupLink, '_blank');
    }
    handleClose();
  };

  const handleChatClick = () => {
    if (config?.chatLink) {
      window.open(config.chatLink, '_blank');
    }
    handleClose();
  };

  // Don't render if config is not active or no links available
  if (loading || !config || !config.isActive || (!config.groupLink && !config.chatLink)) {
    return null;
  }

  return (
    <>
      <Tooltip title="WhatsApp Support" placement="left">
        <Fab
          color="primary"
          aria-label="whatsapp"
          onClick={handleClick}
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1000,
            background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
            '&:hover': {
              background: 'linear-gradient(135deg, #128C7E 0%, #075E54 100%)',
              transform: 'scale(1.1)',
            },
            transition: 'all 0.3s ease',
            boxShadow: '0 4px 20px rgba(37, 211, 102, 0.4)',
          }}
        >
          <WhatsApp sx={{ color: 'white', fontSize: 28 }} />
        </Fab>
      </Tooltip>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        anchorOrigin={{
          vertical: 'top',
          horizontal: 'left',
        }}
        transformOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        PaperProps={{
          sx: {
            minWidth: 200,
            mt: -1,
            borderRadius: 2,
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.12)',
          },
        }}
      >
        <Box sx={{ p: 2, pb: 1 }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 'bold', color: 'primary.main' }}>
            WhatsApp Support
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Get help and connect with us
          </Typography>
        </Box>
        
        <Divider />
        
        {config.groupLink && (
          <MenuItem onClick={handleGroupClick} sx={{ py: 1.5 }}>
            <ListItemIcon>
              <Group color="primary" />
            </ListItemIcon>
            <ListItemText 
              primary="Join Group" 
              secondary="Connect with community"
            />
          </MenuItem>
        )}
        
        {config.chatLink && (
          <MenuItem onClick={handleChatClick} sx={{ py: 1.5 }}>
            <ListItemIcon>
              <Chat color="primary" />
            </ListItemIcon>
            <ListItemText 
              primary="Direct Chat" 
              secondary="Chat with support"
            />
          </MenuItem>
        )}
        
        <Divider />
        
        <MenuItem onClick={handleClose} sx={{ py: 1 }}>
          <ListItemIcon>
            <Close fontSize="small" />
          </ListItemIcon>
          <ListItemText primary="Close" />
        </MenuItem>
      </Menu>
    </>
  );
}
