import { Timestamp } from 'firebase/firestore';

export interface GameSubmission {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  gamePlanId: string;
  gamePlanTitle: string;
  screenshotUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  submittedAt: Timestamp;
  reviewedAt?: Timestamp;
  reviewedBy?: string;
  rejectionReason?: string;
  rewardAmount: number;
}

