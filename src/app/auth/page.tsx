'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@mui/material';
import { signInUser, signUpUser, createUserProfile, setUserParent } from '@/lib/firebase-utils';
import { useFirebase } from '@/contexts/FirebaseContext';
import PageLayout from '@/components/layout/PageLayout';
import CardContainer from '@/components/layout/CardContainer';
import AuthForm, { AuthFormData } from '@/components/auth/AuthForm';

export default function HomePage() {
  const router = useRouter();
  const { user, loading: authLoading, userProfile, refreshUserProfile } = useFirebase();

  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [referralCode, setReferralCode] = useState<string | undefined>(undefined);

  // Check for referral code and reset success in URL params
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const code = searchParams.get('code');
    const reset = searchParams.get('reset');
    
    if (code) {
      setReferralCode(code);
      // Automatically switch to signup mode when referral code is present
      setIsLogin(false);
    }
    
    if (reset === 'success') {
      setSuccess('Password reset successful! You can now sign in with your new password.');
      // Clear the URL parameter
      window.history.replaceState(null, '', '/auth');
    }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (user && !authLoading && userProfile) {
      console.log('User profile loaded:', userProfile.role);
      if (userProfile.role === 'admin') {
        router.push('/admin/dashboard');
      } else {
        router.push('/dashboard');
      }
    }
  }, [user, authLoading, userProfile, router]);

  // Show loading state while checking auth
  if (authLoading) {
    return (
      <PageLayout maxWidth="sm">
        <CardContainer>
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            Loading...
          </div>
        </CardContainer>
      </PageLayout>
    );
  }

  // Don't render auth form if user is already logged in
  if (user) {
    return (
      <PageLayout maxWidth="sm">
        <CardContainer>
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            {userProfile ? 'Redirecting to dashboard...' : 'Loading profile...'}
          </div>
        </CardContainer>
      </PageLayout>
    );
  }

  const handleSubmit = async (data: AuthFormData) => {
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login
        await signInUser(data.email, data.password);
        
        // Refresh user profile to get the latest role
        await refreshUserProfile();
        // Redirection will be handled by useEffect when userProfile updates
      } else {
        // Sign up
        if (data.password !== data.confirmPassword) {
          setError('Passwords do not match');
          setLoading(false);
          return;
        }

        if (data.password.length < 6) {
          setError('Password must be at least 6 characters long');
          setLoading(false);
          return;
        }

        const userCredential = await signUpUser(data.email, data.password);
        
        // Prepare additional data for user profile
        const additionalData: { name?: string; country?: string; joinedByRefCode?: string; parentId?: string } = {
          name: data.name,
          country: data.country,
        };

        // Only add referral-related fields if they have valid values
        if (data.parentId) {
          additionalData.parentId = data.parentId;
        }
        
        if (data.referralCode && data.referralCode.trim()) {
          additionalData.joinedByRefCode = data.referralCode.trim();
        }

        console.log('Creating user profile...');
        await createUserProfile(userCredential.user, 'user', additionalData);
        
        console.log('Refreshing user profile...');
        // Refresh user profile to get the newly created profile
        await refreshUserProfile();
        console.log('Profile refresh completed');
        
        // For signup, directly redirect to user dashboard since new users are always 'user' role
        router.push('/dashboard');
      }
    } catch (error: any) {
      console.error('Auth error:', error);
      setError(error.message || 'An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMode = () => {
    setIsLogin(!isLogin);
    const searchParams = new URLSearchParams(window.location.search);
    const code = searchParams.get('code');
    if (code != undefined) {
      window.history.replaceState(null, '', '/auth');
      window.location.reload();
    }
 
    setError('');
  };

  return (
    <PageLayout 
      maxWidth="sm"
     
    >
      <CardContainer>
        <AuthForm
          isLogin={referralCode ? false : isLogin}
          onSubmit={handleSubmit}
          onToggleMode={handleToggleMode}
          loading={loading}
          error={error}
          success={success}
          referralCode={referralCode}
          onSignupWithReferral={handleSubmit}
        />
      </CardContainer>
    </PageLayout>
  );
}
