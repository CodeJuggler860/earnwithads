'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Alert,
  CircularProgress,
  Chip,
  Divider,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  AccountBalance,
  Payment,
  CreditCard,
  CloudUpload,
  Close,
  CheckCircle,
  Error,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { Plan } from '@/data/plans';
import { PaymentMethod } from '@/data/paymentMethods';
import { 
  getPaymentMethods, 
  createPlanRequest, 
  checkTransactionIdExists,
  assignPlanToUser 
} from '@/lib/firebase-utils';
// import { ref, uploadBytes, getDownloadURL } from 'firebase/storage'; // Temporarily disabled due to CORS
// import { storage } from '@/lib/firebase'; // Temporarily disabled due to CORS

interface PurchasePlanFormProps {
  plan: Plan;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function PurchasePlanForm({ plan, onSuccess, onCancel }: PurchasePlanFormProps) {
  const router = useRouter();
  const { user, userProfile ,refreshUserProfile} = useFirebase();
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<PaymentMethod | null>(null);
  const [transactionId, setTransactionId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [step, setStep] = useState<'select-payment' | 'payment-details'>('select-payment');
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    loadPaymentMethods();
   
  }, []);

  useEffect(() => {
    const loadProfile = async () => {
      if (user) {
        setProfileLoading(true);
        await refreshUserProfile();
      }
    };
    
    loadProfile();
  }, [user, refreshUserProfile]);

  useEffect(() => {
    console.log('userProfile updated:', userProfile);
    if (userProfile !== null) {
      setProfileLoading(false);
    }
  }, [userProfile]);

  const loadPaymentMethods = async () => {
    try {
      const methods = await getPaymentMethods();
      const activeMethods = methods.filter(method => method.isActive);
      setPaymentMethods(activeMethods);
    } catch (error) {
      console.error('Error loading payment methods:', error);
      setError('Failed to load payment methods');
    }
  };

  const handlePaymentMethodSelect = (paymentMethod: PaymentMethod) => {
    setSelectedPaymentMethod(paymentMethod);
    setStep('payment-details');
  };

  const handleScreenshotChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file');
        return;
      }
      
      // Check initial file size (will be compressed later)
      const maxSizeMB = 10; // Allow up to 10MB original files
      if (file.size > maxSizeMB * 1024 * 1024) {
        setError(`File size too large. Please select an image smaller than ${maxSizeMB}MB`);
        return;
      }
      
      setScreenshot(file);
      setError(''); // Clear any previous errors
      
      const reader = new FileReader();
      reader.onload = (e) => {
        setScreenshotPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const compressImage = (file: File, maxSizeBytes: number): Promise<File> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Calculate new dimensions while maintaining aspect ratio
        let { width, height } = img;
        const maxDimension = 1200; // Max width/height
        
        if (width > height && width > maxDimension) {
          height = (height * maxDimension) / width;
          width = maxDimension;
        } else if (height > maxDimension) {
          width = (width * maxDimension) / height;
          height = maxDimension;
        }
        
        canvas.width = width;
        canvas.height = height;
        
        // Draw and compress image
        ctx?.drawImage(img, 0, 0, width, height);
        
        // Start with high quality and reduce if needed
        let quality = 0.9;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        
        // Check if size is within limit, reduce quality if needed
        const checkSize = () => {
          const base64Length = dataUrl.length - 'data:image/jpeg;base64,'.length;
          const sizeInBytes = Math.ceil((base64Length * 3) / 4);
          
          if (sizeInBytes <= maxSizeBytes || quality <= 0.1) {
            // Convert data URL back to File
            const byteString = atob(dataUrl.split(',')[1]);
            const mimeString = dataUrl.split(',')[0].split(':')[1].split(';')[0];
            const ab = new ArrayBuffer(byteString.length);
            const ia = new Uint8Array(ab);
            
            for (let i = 0; i < byteString.length; i++) {
              ia[i] = byteString.charCodeAt(i);
            }
            
            const compressedFile = new File([ab], file.name, { type: mimeString });
            console.log(`Image compressed: ${file.size} -> ${compressedFile.size} bytes (${Math.round((compressedFile.size / file.size) * 100)}%)`);
            resolve(compressedFile);
          } else {
            quality -= 0.1;
            dataUrl = canvas.toDataURL('image/jpeg', quality);
            checkSize();
          }
        };
        
        checkSize();
      };
      
      img.onerror = reject;
      img.src = URL.createObjectURL(file);
    });
  };

  const handleSubmit = async () => {
    console.log('Submit button clicked');
    console.log('User:', user);
    console.log('UserProfile:', userProfile);
    console.log('SelectedPaymentMethod:', selectedPaymentMethod);
    console.log('TransactionId:', transactionId);
    console.log('Screenshot:', screenshot);

    if (!user || !userProfile || !selectedPaymentMethod) {
      console.log('Missing required data:', { user: !!user, userProfile: !!userProfile, selectedPaymentMethod: !!selectedPaymentMethod });
      setError('Missing required data. Please try again.');
      return;
    }

    // Validate required fields
    if (!transactionId.trim()) {
      console.log('Transaction ID is empty');
      setError('Transaction ID is required');
      return;
    }

    if (!screenshot) {
      console.log('Screenshot is missing');
      setError('Payment screenshot is required');
      return;
    }

    setLoading(true);
    setError('');
    console.log('Starting submission process...');

    try {
      console.log('Checking transaction ID...');
      // Check if transaction ID already exists
      const transactionExists = await checkTransactionIdExists(transactionId);
      if (transactionExists) {
        console.log('Transaction ID already exists');
        setError('This transaction ID has already been used. Please use a different one.');
        setLoading(false);
        return;
      }

      console.log('Processing screenshot...');
      // Compress and convert screenshot to data URL for Firestore storage
      let screenshotDataUrl = '';
      if (screenshot) {
        try {
          // Compress image to reduce file size
          const compressedImage = await compressImage(screenshot, 1048487); // 1MB limit
          console.log('Screenshot compressed successfully');
          
          // Convert compressed file to base64 data URL
          const reader = new FileReader();
          screenshotDataUrl = await new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(compressedImage);
          });
          console.log('Compressed screenshot converted to data URL for Firestore storage');
        } catch (processingError) {
          console.error('Screenshot processing failed:', processingError);
          setError(`Screenshot processing failed: ${String(processingError)}`);
          setLoading(false);
          return;
        }
      }

      console.log('Creating plan request...');
      // Create plan request
      console.log(plan);
      const planRequestData = {
        userId: user.uid,
        userEmail: user.email || '',
        userName: userProfile.displayName || user.email || '',
        planId: plan.id,
        planTitle: plan.title,
        planPrice: plan.price,
        paymentMethodId: selectedPaymentMethod.id,
        paymentMethodTitle: selectedPaymentMethod.title,
        accountTitle: selectedPaymentMethod.accountTitle,
        accountNumber: selectedPaymentMethod.accountNumber,
        transactionId: transactionId,
        screenshotUrl: screenshotDataUrl,
        status: 'pending' as const,
        planMinWithdrawalLimit: plan.minWithdrawalLimit,
      };

      console.log('Plan request data:', planRequestData);
      try {
        await createPlanRequest(planRequestData);
        console.log('Plan request created successfully');
      } catch (planRequestError) {
        console.error('Plan request creation failed:', planRequestError);
        setError(`Plan request creation failed: ${String(planRequestError)}`);
        setLoading(false);
        return;
      }
      
      if (onSuccess) {
        console.log('Calling onSuccess callback');
        onSuccess();
        
        }
    } catch (error) {
      console.error('Error submitting plan request:', error);
      setError(`Failed to submit plan request: ${String(error)}`);
    } finally {
      setLoading(false);
      console.log('Submission process completed');
    }
  };

  const getPaymentMethodIcon = (type: string) => {
    switch (type) {
      case 'bank':
        return <AccountBalance color="primary" />;
      case 'easypaisa':
      case 'jazzcash':
        return <Payment color="success" />;
      default:
        return <CreditCard color="info" />;
    }
  };

  const getPaymentMethodColor = (type: string) => {
    switch (type) {
      case 'bank':
        return 'primary';
      case 'easypaisa':
        return 'success';
      case 'jazzcash':
        return 'warning';
      default:
        return 'info';
    }
  };



  if (step === 'select-payment') {
    return (
      <Box sx={{ width: '100%' }}>
        <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
          Select Payment Method
        </Typography>
        
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4, textAlign: 'center' }}>
          Choose how you'd like to pay for the {plan.title} plan (Rs. {plan.price.toLocaleString()})
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {paymentMethods.map((paymentMethod) => (
            <Card
              key={paymentMethod.id}
              sx={{
                cursor: 'pointer',
                border: '2px solid transparent',
                '&:hover': {
                  borderColor: 'primary.main',
                  bgcolor: 'action.hover',
                },
              }}
              onClick={() => handlePaymentMethodSelect(paymentMethod)}
            >
              <CardContent sx={{ p: 3 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {getPaymentMethodIcon(paymentMethod.type)}
                    <Box sx={{ ml: 2 }}>
                      <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                        {paymentMethod.title}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        {paymentMethod.description}
                      </Typography>
                    </Box>
                  </Box>
                  <Chip
                    label={paymentMethod.type.toUpperCase()}
                    size="small"
                    color={getPaymentMethodColor(paymentMethod.type) as any}
                    variant="outlined"
                  />
                </Box>
              </CardContent>
            </Card>
          ))}
        </Box>

        {paymentMethods.length === 0 && (
          <Alert severity="warning" sx={{ mt: 3 }}>
            No payment methods are currently available. Please contact support.
          </Alert>
        )}

        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 4 }}>
          <Button variant="outlined" onClick={onCancel}>
            Cancel
          </Button>
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ width: '100%' }}>
      <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 3, textAlign: 'center' }}>
        Payment Details
      </Typography>

      {profileLoading && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            Loading your profile information...
          </Typography>
        </Alert>
      )}

      {selectedPaymentMethod && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <Typography variant="body2">
            <strong>Payment Method:</strong> {selectedPaymentMethod.title}<br />
            <strong>Account Title:</strong> {selectedPaymentMethod.accountTitle}<br />
            <strong>Account Number:</strong> {selectedPaymentMethod.accountNumber}
            {selectedPaymentMethod.bankName && (
              <>
                <br />
                <strong>Bank:</strong> {selectedPaymentMethod.bankName}
              </>
            )}
          </Typography>
        </Alert>
      )}

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        <TextField
          fullWidth
          label="Transaction ID"
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
          placeholder="Enter the transaction ID from your payment"
          required
          helperText="Enter the transaction ID or reference number from your payment"
        />

        <Box>
          <Typography variant="subtitle1" sx={{ mb: 2 }}>
            Payment Screenshot <span style={{ color: 'red' }}>*</span>
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Please upload a screenshot of your payment transaction as proof
          </Typography>
          <input
            accept="image/*"
            style={{ display: 'none' }}
            id="screenshot-upload"
            type="file"
            onChange={handleScreenshotChange}
            required
          />
          <label htmlFor="screenshot-upload">
            <Button
              variant={screenshot ? "contained" : "outlined"}
              component="span"
              startIcon={<CloudUpload />}
              fullWidth
              sx={{ 
                height: 56,
                ...(screenshot && {
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  '&:hover': {
                    background: 'linear-gradient(135deg, #059669 0%, #047857 100%)',
                  },
                })
              }}
            >
              {screenshot ? `Screenshot Uploaded: ${screenshot.name}` : 'Upload Screenshot'}
            </Button>
          </label>
          
          {screenshotPreview && (
            <Box sx={{ mt: 2, position: 'relative', display: 'inline-block' }}>
              <img
                src={screenshotPreview}
                alt="Screenshot preview"
                style={{ maxWidth: '100%', maxHeight: 200, borderRadius: 8 }}
              />
              <IconButton
                size="small"
                sx={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  bgcolor: 'rgba(0,0,0,0.5)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(0,0,0,0.7)' },
                }}
                onClick={() => {
                  setScreenshot(null);
                  setScreenshotPreview('');
                }}
              >
                <Close />
              </IconButton>
            </Box>
          )}
        </Box>

          <Divider />

          <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 2 }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1 }}>
              Order Summary
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Plan:</Typography>
              <Typography sx={{ fontWeight: 'medium' }}>{plan.title}</Typography>
            </Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
              <Typography>Price:</Typography>
              <Typography sx={{ fontWeight: 'bold', color: 'primary.main' }}>
                Rs. {plan.price.toLocaleString()}
              </Typography>
            </Box>
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center', mt: 4 }}>
          <Button variant="outlined" onClick={() => setStep('select-payment')}>
            Back
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              console.log('Submit button clicked - test');
              handleSubmit();
            }}
            disabled={loading || profileLoading || !transactionId.trim() || !screenshot}
            sx={{
              background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
              '&:hover': {
                background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
              },
              '&:disabled': {
                background: 'grey.300',
                color: 'grey.500',
              },
            }}
          >
            {loading ? <CircularProgress size={24} /> : profileLoading ? 'Loading Profile...' : 'Submit Payment'}
          </Button>
        </Box>

        <Alert severity="info" sx={{ mt: 3 }}>
          <Typography variant="body2">
            <strong>Required Information:</strong><br />
            • Transaction ID from your payment<br />
            • Screenshot of your payment transaction<br />
            • Both fields are mandatory for plan activation
          </Typography>
        </Alert>

       
      </Box>
  );
}
