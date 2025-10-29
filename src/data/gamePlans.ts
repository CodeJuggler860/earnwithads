export interface GamePlan {
  id: string;
  title: string;
  description: string;
  price: number;
  gameUrl: string;
  rewardAmount: number; // Amount earned per approved screenshot
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export const defaultGamePlans: Omit<GamePlan, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Basic Game Plan',
    description: 'Access to basic games and earn rewards',
    price: 100,
    gameUrl: 'https://example.com/game',
    rewardAmount: 10,
    isActive: true,
  },
  {
    title: 'Premium Game Plan',
    description: 'Access to premium games with higher rewards',
    price: 500,
    gameUrl: 'https://example.com/premium-game',
    rewardAmount: 50,
    isActive: true,
  },
];

