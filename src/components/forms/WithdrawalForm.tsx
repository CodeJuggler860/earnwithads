'use client';

import React, { useState, useCallback } from 'react';
import {
  Box,
  TextField,
  MenuItem,
  Button,
  Alert,
  CircularProgress,
  Typography,
  Card,
  CardContent,
  Divider,
  FormHelperText,
  InputAdornment,
} from '@mui/material';
import { AccountBalance, Warning } from '@mui/icons-material';
import { BankSelectionField, pakistaniBanks } from './BankSelectionField';

interface WithdrawalFormData {
  amount: string;
  paymentMethod: string;
  bankCode: string;
  bankAccountTitle: string;
  bankAccountNumber: string;
  accountNumber: string;
  accountTitle: string;
  paymentDetails: string;
}

interface WithdrawalFormProps {
  userBalance: number;
  minWithdrawalLimit: number;
  onSubmit: (data: {
    amount: number;
    paymentMethod: string;
    paymentDetails: string;
    bankAccountTitle?: string;
    bankAccountNumber?: string;
    accountTitle?: string;
    accountNumber?: string;
  }) => Promise<void>;
  onCancel: () => void;
  disabled?: boolean;
}

const paymentMethods = [
  { value: 'bank_transfer', label: 'Bank Transfer', requiresBank: true, requiresAccount: false },
  { value: 'easypaisa', label: 'EasyPaisa', requiresBank: false, requiresAccount: true },
  { value: 'jazzcash', label: 'JazzCash', requiresBank: false, requiresAccount: true },
  { value: 'other', label: 'Other', requiresBank: false, requiresAccount: false },
];

export const WithdrawalForm: React.FC<WithdrawalFormProps> = ({
  userBalance,
  onSubmit,
  onCancel,
  disabled = false,
  minWithdrawalLimit = 100,
}) => {
  const [formData, setFormData] = useState<WithdrawalFormData>({
    amount: '',
    paymentMethod: 'bank_transfer',
    bankCode: '',
    bankAccountTitle: '',
    bankAccountNumber: '',
    accountNumber: '',
    accountTitle: '',
    paymentDetails: '',
  });

  const [errors, setErrors] = useState<Partial<WithdrawalFormData>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Validation functions
  const validateAmount = useCallback((amount: string): string => {
    const numAmount = parseFloat(amount);
    
    if (!amount || amount.trim() === '') {
      return 'Amount is required';
    }
    
    if (isNaN(numAmount) || numAmount <= 0) {
      return 'Please enter a valid amount';
    }
    
    if (numAmount < minWithdrawalLimit) {
      return `Minimum withdrawal amount is Rs. ${minWithdrawalLimit}`;
    }
    
    if (numAmount > userBalance) {
      return `Insufficient balance. Available: Rs. ${userBalance}`;
    }
    
    return '';
  }, [userBalance, minWithdrawalLimit]);

  const validatePaymentDetails = useCallback((data: WithdrawalFormData): string => {
    if (data.paymentMethod === 'bank_transfer') {
      if (!data.bankCode || data.bankCode.trim() === '') {
        return 'Please select a bank';
      }
      
      if (!data.bankAccountTitle || data.bankAccountTitle.trim() === '') {
        return 'Bank account title is required';
      }
      
      if (!data.bankAccountNumber || data.bankAccountNumber.trim() === '') {
        return 'Bank account number is required';
      }
      
      // Validate account number format (basic validation)
      const accountNumber = data.bankAccountNumber.replace(/\s/g, '');
      if (accountNumber.length < 10 || accountNumber.length > 20) {
        return 'Account number should be between 10-20 digits';
      }
      
      if (!/^\d+$/.test(accountNumber)) {
        return 'Account number should contain only digits';
      }
    } else if (data.paymentMethod === 'easypaisa' || data.paymentMethod === 'jazzcash') {
      if (!data.accountTitle || data.accountTitle.trim() === '') {
        return `${data.paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account title is required`;
      }
      
      if (!data.accountNumber || data.accountNumber.trim() === '') {
        return `${data.paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} account number is required`;
      }
      
      // Validate mobile account number format (11 digits for Pakistan)
      const accountNumber = data.accountNumber.replace(/\s/g, '');
      if (accountNumber.length !== 11) {
        return `${data.paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} number should be 11 digits`;
      }
      
      if (!/^\d+$/.test(accountNumber)) {
        return `${data.paymentMethod === 'easypaisa' ? 'EasyPaisa' : 'JazzCash'} number should contain only digits`;
      }
    }
    
    return '';
  }, []);

  const validateForm = useCallback((data: WithdrawalFormData): boolean => {
    const newErrors: Partial<WithdrawalFormData> = {};
    
    // Validate amount
    const amountError = validateAmount(data.amount);
    if (amountError) {
      newErrors.amount = amountError;
    }
    
    // Validate payment details
    const paymentError = validatePaymentDetails(data);
    if (paymentError) {
      if (data.paymentMethod === 'bank_transfer') {
        newErrors.bankCode = paymentError;
      } else if (data.paymentMethod === 'easypaisa' || data.paymentMethod === 'jazzcash') {
        newErrors.accountNumber = paymentError;
      }
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [validateAmount, validatePaymentDetails]);

  const handleInputChange = (field: keyof WithdrawalFormData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
    
    // Clear submit error when user makes changes
    if (submitError) {
      setSubmitError('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (submitting || disabled) return;
    
    // Validate form
    if (!validateForm(formData)) {
      return;
    }
    
    setSubmitting(true);
    setSubmitError('');
    
    try {
      const amount = parseFloat(formData.amount);
      const selectedBank = pakistaniBanks.find(bank => bank.code === formData.bankCode);
      
      await onSubmit({
        amount,
        paymentMethod: formData.paymentMethod,
        paymentDetails: formData.paymentDetails,
        bankAccountTitle: formData.paymentMethod === 'bank_transfer' ? formData.bankAccountTitle : undefined,
        bankAccountNumber: formData.paymentMethod === 'bank_transfer' ? formData.bankAccountNumber : undefined,
        accountTitle: (formData.paymentMethod === 'easypaisa' || formData.paymentMethod === 'jazzcash') ? formData.accountTitle : undefined,
        accountNumber: (formData.paymentMethod === 'easypaisa' || formData.paymentMethod === 'jazzcash') ? formData.accountNumber : undefined,
      });
      
      // Reset form on success
      setFormData({
        amount: '',
        paymentMethod: 'bank_transfer',
        bankCode: '',
        bankAccountTitle: '',
        bankAccountNumber: '',
        accountNumber: '',
        accountTitle: '',
        paymentDetails: '',
      });
      setErrors({});
      
    } catch (error) {
      console.error('Withdrawal submission error:', error);
      setSubmitError(error instanceof Error ? error.message : 'Failed to submit withdrawal request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPaymentMethod = paymentMethods.find(method => method.value === formData.paymentMethod);
  const selectedBank = pakistaniBanks.find(bank => bank.code === formData.bankCode);

  return (
    <Card>
      <CardContent>
        <Box component="form" onSubmit={handleSubmit} sx={{ maxWidth: 600, width: '100%' }}>
          {/* Header */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <AccountBalance color="primary" />
            <Typography variant="h6" component="h2">
              Request Withdrawal
            </Typography>
          </Box>

          {/* Balance Info */}
          <Alert severity="info" sx={{ mb: 3 }}>
            <Typography variant="body2">
              Available Balance: <strong>Rs. {userBalance.toLocaleString()}</strong>
            </Typography>
            <Typography variant="caption" display="block" sx={{ mt: 0.5 }}>
              Minimum withdrawal amount: Rs. {minWithdrawalLimit}
            </Typography>
          </Alert>

          {/* Error Alert */}
          {submitError && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {submitError}
            </Alert>
          )}

          {/* Amount Field */}
          <TextField
            fullWidth
            label="Withdrawal Amount (Rs.)"
            type="number"
            value={formData.amount}
            onChange={(e) => handleInputChange('amount', e.target.value)}
            error={!!errors.amount}
            helperText={errors.amount}
            required
            disabled={submitting || disabled}
            sx={{ mb: 3 }}
            inputProps={{
              min: minWithdrawalLimit,
              max: userBalance,
              step: 1,
            }}
            InputProps={{
              startAdornment: <InputAdornment position="start">Rs.</InputAdornment>,
            }}
          />

          {/* Payment Method */}
          <TextField
            fullWidth
            select
            label="Payment Method"
            value={formData.paymentMethod}
            onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
            required
            disabled={submitting || disabled}
            sx={{ mb: 3 }}
          >
            {paymentMethods.map((method) => (
              <MenuItem key={method.value} value={method.value}>
                {method.label}
              </MenuItem>
            ))}
          </TextField>

          {/* Bank Details Section */}
          {selectedPaymentMethod?.requiresBank && (
            <>
              <Divider sx={{ my: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  Bank Account Details
                </Typography>
              </Divider>

              {/* Bank Selection */}
              <BankSelectionField
                value={formData.bankCode}
                onChange={(value) => handleInputChange('bankCode', value)}
                error={!!errors.bankCode}
                helperText={errors.bankCode}
                required
                disabled={submitting || disabled}
              />

              {/* Account Title */}
              <TextField
                fullWidth
                label="Account Title"
                value={formData.bankAccountTitle}
                onChange={(e) => handleInputChange('bankAccountTitle', e.target.value)}
                required
                disabled={submitting || disabled}
                sx={{ mb: 2 }}
                placeholder="Enter the account holder's name as it appears on bank records"
              />

              {/* Account Number */}
              <TextField
                fullWidth
                label="Account Number"
                value={formData.bankAccountNumber}
                onChange={(e) => handleInputChange('bankAccountNumber', e.target.value)}
                required
                disabled={submitting || disabled}
                sx={{ mb: 3 }}
                placeholder="Enter account number (10-20 digits)"
                inputProps={{
                  maxLength: 20,
                }}
              />
            </>
          )}

          {/* Mobile Payment Account Details Section */}
          {selectedPaymentMethod?.requiresAccount && (
            <>
              <Divider sx={{ my: 3 }}>
                <Typography variant="body2" color="text.secondary">
                  {selectedPaymentMethod.label} Account Details
                </Typography>
              </Divider>

              {/* Account Title */}
              <TextField
                fullWidth
                label="Account Title"
                value={formData.accountTitle}
                onChange={(e) => handleInputChange('accountTitle', e.target.value)}
                required
                disabled={submitting || disabled}
                sx={{ mb: 2 }}
                placeholder={`Enter the ${selectedPaymentMethod.label} account holder's name`}
              />

              {/* Account Number */}
              <TextField
                fullWidth
                label="Account Number"
                value={formData.accountNumber}
                onChange={(e) => handleInputChange('accountNumber', e.target.value)}
                required
                disabled={submitting || disabled}
                sx={{ mb: 3 }}
                placeholder={`Enter ${selectedPaymentMethod.label} number (11 digits)`}
                inputProps={{
                  maxLength: 11,
                }}
              />
            </>
          )}

          {/* Additional Details */}
          <TextField
            fullWidth
            label="Additional Details (Optional)"
            value={formData.paymentDetails}
            onChange={(e) => handleInputChange('paymentDetails', e.target.value)}
            multiline
            rows={3}
            disabled={submitting || disabled}
            sx={{ mb: 3 }}
            placeholder="Enter any additional payment details, notes, or special instructions..."
          />

          {/* Summary */}
          {formData.amount && !errors.amount && (
            <Alert severity="info" sx={{ mb: 3 }}>
              <Typography variant="body2">
                <strong>Summary:</strong> You are requesting Rs. {parseFloat(formData.amount).toLocaleString()} via {selectedPaymentMethod?.label}
                {selectedBank && ` to ${selectedBank.name}`}
                {selectedPaymentMethod?.requiresAccount && formData.accountTitle && ` to ${formData.accountTitle}`}
              </Typography>
            </Alert>
          )}

          {/* Action Buttons */}
          <Box sx={{ 
            display: 'flex', 
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 2, 
            justifyContent: 'flex-end' 
          }}>
            <Button
              variant="outlined"
              onClick={onCancel}
              disabled={submitting || disabled}
              sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={submitting || disabled || !formData.amount}
              startIcon={submitting ? <CircularProgress size={20} /> : undefined}
              sx={{ minWidth: { xs: '100%', sm: 'auto' } }}
            >
              {submitting ? 'Processing...' : 'Submit Request'}
            </Button>
          </Box>



          {/* Warning */}
          <Alert severity="warning" sx={{ mt: 3 }}>
            <Typography variant="body2">
              <strong>Important:</strong> Please ensure all bank details are correct. Incorrect information may delay or prevent your withdrawal.
            </Typography>
          </Alert>
        </Box>
      </CardContent>
    </Card>
  );
};
