import { Suspense } from 'react';
import { Box, Typography, Card, CardContent, Button, Alert, CircularProgress } from '@mui/material';
import { ArrowBack } from '@mui/icons-material';
import { PageLayout, AuthStatus } from '@/components';
import { Plan } from '@/data/plans';
import PurchasePlanForm from '@/components/plan/PurchasePlanForm';
import PurchasePageClient from './PurchasePageClient';

interface PurchasePageProps {
  params: Promise<{
    planId: string;
  }>;
}

export default async function PurchasePage({ params }: PurchasePageProps) {
  const { planId } = await params;
  
  return (
    <Suspense fallback={
      <PageLayout title="Purchase Plan">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    }>
      <PurchasePageClient planId={planId} />
    </Suspense>
  );
}
