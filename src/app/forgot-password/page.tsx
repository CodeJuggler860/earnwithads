'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { 
  Box, 
  Typography, 
  Alert, 
  Button,
  CircularProgress 
} from '@mui/material';
import { Email, ArrowBack } from '@mui/icons-material';
import { resetUserPassword } from '@/lib/firebase-utils';
import PageLayout from '@/components/layout/PageLayout';
import CardContainer from '@/components/layout/CardContainer';
import FormField from '@/components/forms/FormField';
import SubmitButton from '@/components/forms/SubmitButton';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await resetUserPassword(email);
      setSuccess(true);
    } catch (error: any) {
      console.error('Password reset error:', error);
      setError(error.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout maxWidth="sm">
      <CardContainer>
        <Box component="form" onSubmit={handleSubmit}>
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
              Forgot Password
            </Typography>
            <Typography variant="body1" color="text.secondary">
              Enter your email address and we'll send you a link to reset your password
            </Typography>
          </Box>

          {/* Success Message */}
          {success && (
            <Alert severity="success" sx={{ mb: 3 }}>
              <Typography variant="body1" sx={{ mb: 1 }}>
                Password reset email sent!
              </Typography>
              <Typography variant="body2">
                Check your email inbox and follow the instructions to reset your password.
              </Typography>
            </Alert>
          )}

          {/* Error Alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Form Fields */}
          {!success && (
            <>
              <FormField
                label="Email Address"
                value={email}
                onChange={setEmail}
                type="email"
                required
                startIcon={<Email color="action" />}
                placeholder="Enter your email address"
              />

              {/* Submit Button */}
              <SubmitButton 
                loading={loading}
                disabled={!email.trim()}
                sx={{ mt: 2 }}
              >
                Send Reset Link
              </SubmitButton>
            </>
          )}

          {/* Back to Login */}
          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Button
              component={Link}
              href="/auth"
              startIcon={<ArrowBack />}
              sx={{ mt: 1 }}
            >
              Back to Sign In
            </Button>
          </Box>
        </Box>
      </CardContainer>
    </PageLayout>
  );
}
