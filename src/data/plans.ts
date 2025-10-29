export interface Plan {
  id: string;
  title: string;
  price: number;
  adsEarning: number; // per ad
  refEarning: number; // direct referral earning
  indirectEarningLevels: number; // up to 5 levels
  indirectEarningPercentages: number[]; // percentage for each level
  description: string;
  features: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  minWithdrawalLimit: number;
}

