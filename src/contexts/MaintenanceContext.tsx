'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { MaintenanceConfig, getMaintenanceConfig } from '@/lib/firebase-utils';

interface MaintenanceContextType {
  maintenanceConfig: MaintenanceConfig | null;
  loading: boolean;
  isMaintenanceMode: boolean;
}

const MaintenanceContext = createContext<MaintenanceContextType>({
  maintenanceConfig: null,
  loading: true,
  isMaintenanceMode: false,
});

export const useMaintenance = () => {
  const context = useContext(MaintenanceContext);
  if (!context) {
    throw new Error('useMaintenance must be used within a MaintenanceProvider');
  }
  return context;
};

interface MaintenanceProviderProps {
  children: React.ReactNode;
}

export const MaintenanceProvider: React.FC<MaintenanceProviderProps> = ({ children }) => {
  const [maintenanceConfig, setMaintenanceConfig] = useState<MaintenanceConfig | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkMaintenanceMode = async () => {
      try {
        const config = await getMaintenanceConfig();
        setMaintenanceConfig(config);
      } catch (error) {
        console.error('Error checking maintenance mode:', error);
      } finally {
        setLoading(false);
      }
    };

    checkMaintenanceMode();

    // Check for maintenance mode updates every 30 seconds
    const interval = setInterval(checkMaintenanceMode, 30000);

    return () => clearInterval(interval);
  }, []);

  const value = {
    maintenanceConfig,
    loading,
    isMaintenanceMode: maintenanceConfig?.isEnabled || false,
  };

  return (
    <MaintenanceContext.Provider value={value}>
      {children}
    </MaintenanceContext.Provider>
  );
};
