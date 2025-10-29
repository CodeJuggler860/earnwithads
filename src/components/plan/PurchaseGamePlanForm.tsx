'use client';

import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
} from '@mui/material';
import {
  Close,
  CloudUpload,
  Visibility,
  VisibilityOff,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import {
  getPaymentMethods,
  createGamePlanRequest,
  checkGameTransactionIdExists,
  PaymentMethod,
} from '@/lib/firebase-utils';
import { GamePlan } from '@/data/gamePlans';

interface PurchaseGamePlanFormProps {
  open: boolean;
  onClose: () => void;
  gamePlan: GamePlan;
  onSuccess?: () => void;
}

// Image compression utility
const compressImage = async (file: File, maxSizeKB: number): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const maxDimension = 1920;
        
        if (width > height && width > maxDimension) {
          height = (height * maxDimension) / width;
          width = maxDimension;
        } else if (height > maxDimension) {
          width = (width * maxDimension) / height;
          height = maxDimension;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        
        let quality = 0.9;
        const maxSizeBytes = maxSizeKB * 1024;
        
        const tryCompress = () => {
          canvas.toBlob(
            (blob) => {
              if (blob) {
                if (blob.size <= maxSizeBytes || quality <= 0.1) {
                  const compressedFile = new File([blob], file.name, {
                    type: 'image/jpeg',
                    lastModified: Date.now(),
                  });
                  resolve(compressedFile);
                } else {
                  quality -= 0.1;
                  tryCompress();
                }
              } else {
                reject(new Error('Failed to compress image'));
              }
            },
            'image/jpeg',
            quality
          );
        };
        
        tryCompress();
      };
    };
    reader.onerror = reject;
  });
};

export default function PurchaseGamePlanForm({
  open,
  onClose,
  gamePlan,
  onSuccess,
}: PurchaseGamePlanFormProps) {
  const { user, userProfile } = useFirebase();
  
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('');
  const [accountTitle, setAccountTitle] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [transactionId, setTransactionId] = useState('');
  const [screenshot, setScreenshot] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAccountNumber, setShowAccountNumber] = useState(false);

  useEffect(() => {
    if (open) {
      loadPaymentMethods();
    }
  }, [open]);

  const loadPaymentMethods = async () => {
    try {
      const methods = await getPaymentMethods();
      setPaymentMethods(methods.filter(m => m.isActive));
    } catch (error) {
      console.error('Error loading payment methods:', error);
      setError('Failed to load payment methods');
    }
  };

  const handleScreenshotChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setScreenshot(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setScreenshotPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async () => {
    setError('');
    
    if (!selectedPaymentMethod) {
      setError('Please select a payment method');
      return;
    }
    
    if (!accountTitle || !accountNumber || !transactionId) {
      setError('Please fill in all required fields');
      return;
    }
    
    if (!screenshot) {
      setError('Please upload a payment screenshot');
      return;
    }

    setLoading(true);

    try {
      // Check if transaction ID already exists
      const transactionExists = await checkGameTransactionIdExists(transactionId);
      if (transactionExists) {
        setError('This transaction ID has already been used. Please use a different one.');
        setLoading(false);
        return;
      }

      // Compress and convert screenshot to data URL
      let screenshotDataUrl = '';
      if (screenshot) {
        try {
          const compressedImage = await compressImage(screenshot, 1048487);
          const reader = new FileReader();
          screenshotDataUrl = await new Promise((resolve, reject) => {
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(compressedImage);
          });
        } catch (processingError) {
          setError(`Screenshot processing failed: ${String(processingError)}`);
          setLoading(false);
          return;
        }
      }

      const selectedMethod = paymentMethods.find(m => m.id === selectedPaymentMethod);
      
      const gamePlanRequestData = {
        userId: user!.uid,
        userEmail: userProfile!.email,
        userName: userProfile!.displayName || userProfile!.email,
        gamePlanId: gamePlan.id,
        gamePlanTitle: gamePlan.title,
        gamePlanPrice: gamePlan.price,
        paymentMethodId: selectedPaymentMethod,
        paymentMethodTitle: selectedMethod!.title,
        accountTitle,
        accountNumber,
        transactionId,
        screenshotUrl: screenshotDataUrl,
        status: 'pending' as const,
      };

      await createGamePlanRequest(gamePlanRequestData);
      
      if (onSuccess) {
        onSuccess();
      }
      
      handleClose();
      alert('Game plan request submitted successfully! Please wait for admin approval.');
    } catch (error) {
      console.error('Error submitting game plan request:', error);
      setError('Failed to submit game plan request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedPaymentMethod('');
    setAccountTitle('');
    setAccountNumber('');
    setTransactionId('');
    setScreenshot(null);
    setScreenshotPreview('');
    setError('');
    setLoading(false);
    onClose();
  };

  const selectedMethod = paymentMethods.find(m => m.id === selectedPaymentMethod);

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Purchase {gamePlan.title}</Typography>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>
      
      <DialogContent>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          {/* Game Plan Info */}
          <Box sx={{ p: 2, bgcolor: 'primary.50', borderRadius: 1 }}>
            <Typography variant="h6" gutterBottom>
              {gamePlan.title}
            </Typography>
            <Typography variant="body2" color="text.secondary" paragraph>
              {gamePlan.description}
            </Typography>
            <Typography variant="h6" color="primary.main">
              Price: Rs. {gamePlan.price.toLocaleString()}
            </Typography>
            <Typography variant="body2" color="success.main" sx={{ mt: 1 }}>
              Reward per screenshot: Rs. {gamePlan.rewardAmount.toLocaleString()}
            </Typography>
          </Box>

          {/* Payment Method Selection */}
          <FormControl fullWidth required>
            <InputLabel>Payment Method</InputLabel>
            <Select
              value={selectedPaymentMethod}
              onChange={(e) => setSelectedPaymentMethod(e.target.value)}
              label="Payment Method"
            >
              {paymentMethods.map((method) => (
                <MenuItem key={method.id} value={method.id}>
                  {method.title}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedMethod && (
            <>
              <Box sx={{ p: 2, bgcolor: 'grey.50', borderRadius: 1 }}>
                <Typography variant="subtitle2" gutterBottom>
                  Payment Details
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {selectedMethod.description}
                </Typography>
                <Box sx={{ mt: 1 }}>
                  <Typography variant="body2">
                    <strong>Account Title:</strong> {selectedMethod.accountTitle}
                  </Typography>
                  <Typography variant="body2">
                    <strong>Account Number:</strong> {selectedMethod.accountNumber}
                  </Typography>
                  {selectedMethod.bankName && (
                    <Typography variant="body2">
                      <strong>Bank:</strong> {selectedMethod.bankName}
                    </Typography>
                  )}
                </Box>
              </Box>

              <TextField
                label="Your Account Title"
                value={accountTitle}
                onChange={(e) => setAccountTitle(e.target.value)}
                fullWidth
                required
                placeholder="Enter your account title"
              />

              <TextField
                label="Your Account Number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                fullWidth
                required
                placeholder="Enter your account number"
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowAccountNumber(!showAccountNumber)}
                        edge="end"
                      >
                        {showAccountNumber ? <VisibilityOff /> : <Visibility />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                type={showAccountNumber ? 'text' : 'password'}
              />

              <TextField
                label="Transaction ID"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
                fullWidth
                required
                placeholder="Enter the transaction ID from your payment"
              />

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Payment Screenshot *
                </Typography>
                <input
                  accept="image/*"
                  style={{ display: 'none' }}
                  id="screenshot-upload"
                  type="file"
                  onChange={handleScreenshotChange}
                />
                <label htmlFor="screenshot-upload">
                  <Button
                    variant="outlined"
                    component="span"
                    startIcon={<CloudUpload />}
                    fullWidth
                  >
                    {screenshot ? 'Change Screenshot' : 'Upload Payment Screenshot'}
                  </Button>
                </label>
                {screenshotPreview && (
                  <Box sx={{ mt: 2 }}>
                    <img
                      src={screenshotPreview}
                      alt="Screenshot preview"
                      style={{ width: '100%', maxHeight: 300, objectFit: 'contain', borderRadius: 8 }}
                    />
                  </Box>
                )}
              </Box>
            </>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 3 }}>
        <Button onClick={handleClose} disabled={loading}>
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          variant="contained"
          disabled={loading || !selectedPaymentMethod || !accountTitle || !accountNumber || !transactionId || !screenshot}
        >
          {loading ? <CircularProgress size={24} /> : 'Submit Request'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

