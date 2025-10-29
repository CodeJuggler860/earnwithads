export interface PaymentMethod {
  id: string;
  title: string;
  type: 'bank' | 'easypaisa' | 'jazzcash' | 'other';
  accountTitle: string;
  accountNumber: string;
  bankName?: string;
  description?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const defaultPaymentMethods: PaymentMethod[] = [
  {
    id: '1',
    title: 'HBL Bank Account',
    type: 'bank',
    accountTitle: 'Earn with Ads',
    accountNumber: '1234-5678-9012-3456',
    bankName: 'Habib Bank Limited',
    description: 'Main business account for plan payments',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '2',
    title: 'EasyPaisa Account',
    type: 'easypaisa',
    accountTitle: 'Earn with Ads',
    accountNumber: '0300-1234567',
    description: 'EasyPaisa mobile account for quick payments',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    id: '3',
    title: 'JazzCash Account',
    type: 'jazzcash',
    accountTitle: 'Earn with Ads',
    accountNumber: '0300-7654321',
    description: 'JazzCash mobile account for digital payments',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];
