import React from 'react';
import {
  TextField,
  MenuItem,
  Box,
  Typography,
  FormHelperText,
} from '@mui/material';

export interface Bank {
  code: string;
  name: string;
  type: 'commercial' | 'islamic' | 'microfinance';
}

export const pakistaniBanks: Bank[] = [
  // Commercial Banks
  { code: 'HBL', name: 'Habib Bank Limited (HBL)', type: 'commercial' },
  { code: 'UBL', name: 'United Bank Limited (UBL)', type: 'commercial' },
  { code: 'MCB', name: 'MCB Bank Limited', type: 'commercial' },
  { code: 'ABL', name: 'Allied Bank Limited (ABL)', type: 'commercial' },
  { code: 'NBP', name: 'National Bank of Pakistan (NBP)', type: 'commercial' },
  { code: 'JSBL', name: 'JS Bank Limited', type: 'commercial' },
  { code: 'BOP', name: 'Bank of Punjab (BOP)', type: 'commercial' },
  { code: 'SBL', name: 'Summit Bank Limited', type: 'commercial' },
  { code: 'FBL', name: 'Faysal Bank Limited', type: 'commercial' },
  { code: 'AKBL', name: 'Askari Bank Limited', type: 'commercial' },
  { code: 'SCBL', name: 'Standard Chartered Bank Pakistan', type: 'commercial' },
  { code: 'CITI', name: 'Citibank Pakistan', type: 'commercial' },
  { code: 'SBP', name: 'Soneri Bank Pakistan', type: 'commercial' },
  { code: 'BIPL', name: 'BankIslami Pakistan Limited', type: 'islamic' },
  { code: 'MIBL', name: 'Meezan Bank Limited', type: 'islamic' },
  { code: 'DBPL', name: 'Dubai Islamic Bank Pakistan Limited', type: 'islamic' },
  { code: 'KMBL', name: 'Khushhali Microfinance Bank Limited', type: 'microfinance' },
  { code: 'TMBL', name: 'Telenor Microfinance Bank Limited', type: 'microfinance' },
  { code: 'PMBL', name: 'Pakistan Microfinance Investment Company', type: 'microfinance' },
  { code: 'OTHER', name: 'Other Bank', type: 'commercial' },
];

interface BankSelectionFieldProps {
  value: string;
  onChange: (value: string) => void;
  error?: boolean;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
}

export const BankSelectionField: React.FC<BankSelectionFieldProps> = ({
  value,
  onChange,
  error = false,
  helperText,
  required = false,
  disabled = false,
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  const selectedBank = pakistaniBanks.find(bank => bank.code === value);

  return (
    <Box>
      <TextField
        select
        fullWidth
        label="Select Bank"
        value={value}
        onChange={handleChange}
        error={error}
        required={required}
        disabled={disabled}
        sx={{ mb: 1 }}
      >
        <MenuItem value="">
          <em>Select a bank</em>
        </MenuItem>
        {pakistaniBanks.map((bank) => (
          <MenuItem key={bank.code} value={bank.code}>
            <Box>
              <Typography variant="body1">
                {bank.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {bank.type.charAt(0).toUpperCase() + bank.type.slice(1)} Bank
              </Typography>
            </Box>
          </MenuItem>
        ))}
      </TextField>
      
      {selectedBank && (
        <FormHelperText sx={{ mb: 1 }}>
          Selected: {selectedBank.name}
        </FormHelperText>
      )}
      
      {helperText && (
        <FormHelperText error={error}>
          {helperText}
        </FormHelperText>
      )}
    </Box>
  );
};
