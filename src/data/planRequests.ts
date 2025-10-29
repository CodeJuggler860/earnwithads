export interface PlanRequest {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  planTitle: string;
  planPrice: number;
  paymentMethodId: string;
  paymentMethodTitle: string;
  accountTitle: string;
  accountNumber: string;
  transactionId: string;
  screenshotUrl?: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
  approvedAt?: Date;
  approvedBy?: string;
  rejectedAt?: Date;
  rejectedBy?: string;
  planMinWithdrawalLimit?: number;
}
