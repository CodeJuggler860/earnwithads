'use client';

import { useMaintenance } from '@/contexts/MaintenanceContext';
import MaintenancePage from './MaintenancePage';
import { Box, CircularProgress } from '@mui/material';

interface MaintenanceWrapperProps {
  children: React.ReactNode;
}

export default function MaintenanceWrapper({ children }: MaintenanceWrapperProps) {
  const { maintenanceConfig, loading, isMaintenanceMode } = useMaintenance();

  // Show loading spinner while checking maintenance status
  if (loading) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        }}
      >
        <CircularProgress size={60} sx={{ color: 'white' }} />
      </Box>
    );
  }

  // Show maintenance page if maintenance mode is enabled
  if (isMaintenanceMode && maintenanceConfig) {
    return <MaintenancePage config={maintenanceConfig} />;
  }

  // Show normal app content
  return <>{children}</>;
}
