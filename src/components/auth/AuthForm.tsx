'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Box,
  Typography,
  Alert,
  Divider,
  Button,
  Chip,
  CircularProgress,
} from '@mui/material';
import {
  Email,
  AccountCircle,
  Public,
  Person,
  CheckCircle,
  Cancel,
} from '@mui/icons-material';
import { MenuItem } from '@mui/material';
import FormField from '../forms/FormField';
import PasswordField from '../forms/PasswordField';
import SubmitButton from '../forms/SubmitButton';
import { sortedCountries } from '@/data/countries';
import { findUserByReferralCode, setUserParent } from '@/lib/firebase-utils';
import { UserProfile } from '@/lib/firebase-utils';

interface AuthFormProps {
  isLogin: boolean;
  onSubmit: (data: AuthFormData) => Promise<void>;
  onToggleMode: () => void;
  loading: boolean;
  error: string;
  success?: string;
  referralCode?: string;
  onSignupWithReferral?: (data: AuthFormData) => Promise<void>;
}

export interface AuthFormData {
  email: string;
  password: string;
  confirmPassword?: string;
  name?: string;
  country?: string;
  referralCode?: string;
  parentId?: string; // UID of the referrer
  joinedByRefCode?: string; // Referral code used to join
}

export default function AuthForm({
  isLogin,
  onSubmit,
  onToggleMode,
  loading,
  error,
  success,
  referralCode,
  onSignupWithReferral,
}: AuthFormProps) {
  const [formData, setFormData] = useState<AuthFormData>({
    email: '',
    password: '',
    confirmPassword: '',
    name: '',
    country: '',
    referralCode: referralCode || '',
  });

  const [referralVerification, setReferralVerification] = useState<{
    loading: boolean;
    verified: boolean;
    referrer?: UserProfile;
    error?: string;
  }>({
    loading: false,
    verified: false,
  });

  const [isAutoFilled, setIsAutoFilled] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Check if referral code is provided but invalid
    if (formData.referralCode && formData.referralCode.trim() && !referralVerification.verified) {
      // Don't proceed if referral code is invalid
      return;
    }
    
    // Use referral-specific signup if available and we have a valid referral
    if (!isLogin && formData.parentId && onSignupWithReferral) {
      await onSignupWithReferral(formData);
    } else {
      await onSubmit(formData);
    }
  };

  const updateField = (field: keyof AuthFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  // Verify referral code
  const verifyReferralCode = async (code: string) => {
    if (!code.trim()) {
      setReferralVerification({
        loading: false,
        verified: false,
      });
      // Clear parentId when no code
      setFormData(prev => {
        const newData = { ...prev };
        delete newData.parentId;
        delete newData.joinedByRefCode;
        return newData;
      });
      return;
    }

    setReferralVerification({
      loading: true,
      verified: false,
    });

    try {
      const referrer = await findUserByReferralCode(code.trim());
      
      if (referrer) {
        setReferralVerification({
          loading: false,
          verified: true,
          referrer,
        });
        // Set parentId when valid referrer found
        setFormData(prev => ({ 
          ...prev, 
          parentId: referrer.uid,
          joinedByRefCode: code.trim()
        }));
      } else {
        setReferralVerification({
          loading: false,
          verified: false,
          error: 'Invalid referral code',
        });
        // Clear parentId when invalid code
        setFormData(prev => {
          const newData = { ...prev };
          delete newData.parentId;
          delete newData.joinedByRefCode;
          return newData;
        });
      }
    } catch (error) {
      console.error('Error verifying referral code:', error);
      setReferralVerification({
        loading: false,
        verified: false,
        error: 'Error verifying referral code',
      });
      // Clear parentId on error
      setFormData(prev => {
        const newData = { ...prev };
        delete newData.parentId;
        delete newData.joinedByRefCode;
        return newData;
      });
    }
  };

  // Auto-verify referral code when it changes
  useEffect(() => {
    if (formData.referralCode && !isLogin) {
      const timeoutId = setTimeout(() => {
        verifyReferralCode(formData.referralCode!);
      }, 500); // Debounce for 500ms

      return () => clearTimeout(timeoutId);
    }
  }, [formData.referralCode, isLogin]);

  // Auto-fill and verify referral code from props
  useEffect(() => {
    if (referralCode && !isLogin) {
      setFormData(prev => ({ ...prev, referralCode }));
      setIsAutoFilled(true);
      // Verify the code immediately and set parentId
      verifyReferralCode(referralCode);
    }
  }, [referralCode, isLogin]);

  const handleToggleMode = () => {
    setFormData({
      email: '',
      password: '',
      confirmPassword: '',
      name: '',
      country: '',
      referralCode: '',
    });
    onToggleMode();
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      {/* Header */}
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
          {isLogin ? 'Welcome Back' : 'Create Account'}
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {isLogin 
            ? 'Sign in to your account to continue earning' 
            : 'Join our community and start earning money'
          }
        </Typography>
      </Box>

      {/* Success Alert */}
      {success && (
        <Alert severity="success" sx={{ mb: 3 }}>
          {success}
        </Alert>
      )}

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Form Fields */}
      {!isLogin && (
        <>
          <FormField
            label="Full Name"
            value={formData.name || ''}
            onChange={(value) => updateField('name', value)}
            required
            startIcon={<AccountCircle color="action" />}
          />
          
          <FormField
            label="Country"
            value={formData.country || ''}
            onChange={(value) => updateField('country', value)}
            required
            select
            startIcon={<Public color="action" />}
          >
            <MenuItem value="">
              <em>Select a country</em>
            </MenuItem>
            {sortedCountries.map((country) => (
              <MenuItem key={country.code} value={country.name}>
                {country.name}
              </MenuItem>
            ))}
          </FormField>

          <FormField
            label="Referral Code (Optional)"
            value={formData.referralCode || ''}
            onChange={(value) => updateField('referralCode', value)}
            placeholder="Enter referral code to earn bonuses"
            startIcon={<Person color="action" />}
            helperText={
              isAutoFilled 
                ? "Referral code from invitation link" 
                : "Leave empty if you don't have a referral code"
            }
          />

          {/* Referral Code Verification Status */}
          {formData.referralCode && !isLogin && (
            <Box sx={{ mt: 1, mb: 2 }}>
              {isAutoFilled && (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography variant="caption" color="info.main" sx={{ fontStyle: 'italic' }}>
                    ✨ Referral code auto-filled from invitation link
                  </Typography>
                </Box>
              )}
              
              {referralVerification.loading ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CircularProgress size={16} />
                  <Typography variant="body2" color="text.secondary">
                    Verifying referral code...
                  </Typography>
                </Box>
              ) : referralVerification.verified && referralVerification.referrer ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircle color="success" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="success.main">
                    Referred by: {referralVerification.referrer.displayName || referralVerification.referrer.email}
                    <Typography component="span" variant="caption" sx={{ ml: 1, opacity: 0.7 }}>
                      (ID: {referralVerification.referrer.uid})
                    </Typography>
                  </Typography>
                </Box>
              ) : referralVerification.error ? (
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Cancel color="error" sx={{ fontSize: 20 }} />
                  <Typography variant="body2" color="error.main">
                    {referralVerification.error}
                  </Typography>
                </Box>
              ) : null}
            </Box>
          )}
        </>
      )}
      
      <FormField
        label="Email Address"
        value={formData.email}
        onChange={(value) => updateField('email', value)}
        type="email"
        required
        startIcon={<Email color="action" />}
      />

      <PasswordField
        label="Password"
        value={formData.password}
        onChange={(value) => updateField('password', value)}
        required
        sx={{ mb: isLogin ? 1 : 2 }}
      />

      {/* Forgot Password Link - Only show on login */}
      {isLogin && (
        <Box sx={{ textAlign: 'right', mb: 3 }}>
          <Link 
            href="/forgot-password"
            style={{ 
              textDecoration: 'none',
              fontSize: '0.875rem',
              color: '#1976d2'
            }}
          >
            Forgot Password?
          </Link>
        </Box>
      )}

      {!isLogin && (
        <PasswordField
          label="Confirm Password"
          value={formData.confirmPassword || ''}
          onChange={(value) => updateField('confirmPassword', value)}
          required
        />
      )}

      {/* Submit Button */}
      <SubmitButton 
        loading={loading}
        disabled={!isLogin && Boolean(formData.referralCode?.trim()) && !referralVerification.verified}
      >
        {isLogin ? 'Sign In' : 'Create Account'}
      </SubmitButton>

      {/* Invalid Referral Code Error */}
      {!isLogin && formData.referralCode && formData.referralCode.trim() && !referralVerification.verified && !referralVerification.loading && (
        <Alert severity="warning" sx={{ mt: 2 }}>
          Please enter a valid referral code or remove it to continue with signup.
        </Alert>
      )}

      {/* Divider */}
      <Divider sx={{ my: 3 }}>
        <Typography variant="body2" color="text.secondary">
          OR
        </Typography>
      </Divider>

      {/* Toggle Mode */}
      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          {isLogin ? "Don't have an account?" : "Already have an account?"}
        </Typography>
        <Button
          onClick={handleToggleMode}
          sx={{ mt: 1 }}
        >
          {isLogin ? 'Create Account' : 'Sign In'}
        </Button>
      </Box>
    </Box>
  );
}
