// Plan color generation utility
// Generates random colors that work well with both dark and light themes

interface PlanColors {
  primary: string;
  secondary: string;
  light: string;
  dark: string;
  gradient: string;
  hoverGradient: string;
}

// Predefined color palettes that work well in both themes
const colorPalettes: PlanColors[] = [
  {
    primary: '#3B82F6', // Blue
    secondary: '#8B5CF6',
    light: '#DBEAFE',
    dark: '#1E40AF',
    gradient: 'linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)',
    hoverGradient: 'linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)'
  },
  {
    primary: '#10B981', // Emerald
    secondary: '#059669',
    light: '#D1FAE5',
    dark: '#047857',
    gradient: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
    hoverGradient: 'linear-gradient(135deg, #059669 0%, #047857 100%)'
  },
  {
    primary: '#F59E0B', // Amber
    secondary: '#D97706',
    light: '#FEF3C7',
    dark: '#B45309',
    gradient: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)',
    hoverGradient: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)'
  },
  {
    primary: '#EF4444', // Red
    secondary: '#DC2626',
    light: '#FEE2E2',
    dark: '#B91C1C',
    gradient: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)',
    hoverGradient: 'linear-gradient(135deg, #DC2626 0%, #B91C1C 100%)'
  },
  {
    primary: '#8B5CF6', // Purple
    secondary: '#7C3AED',
    light: '#EDE9FE',
    dark: '#5B21B6',
    gradient: 'linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)',
    hoverGradient: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)'
  },
  {
    primary: '#06B6D4', // Cyan
    secondary: '#0891B2',
    light: '#CFFAFE',
    dark: '#0E7490',
    gradient: 'linear-gradient(135deg, #06B6D4 0%, #0891B2 100%)',
    hoverGradient: 'linear-gradient(135deg, #0891B2 0%, #0E7490 100%)'
  },
  {
    primary: '#84CC16', // Lime
    secondary: '#65A30D',
    light: '#ECFCCB',
    dark: '#4D7C0F',
    gradient: 'linear-gradient(135deg, #84CC16 0%, #65A30D 100%)',
    hoverGradient: 'linear-gradient(135deg, #65A30D 0%, #4D7C0F 100%)'
  },
  {
    primary: '#F97316', // Orange
    secondary: '#EA580C',
    light: '#FED7AA',
    dark: '#C2410C',
    gradient: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
    hoverGradient: 'linear-gradient(135deg, #EA580C 0%, #C2410C 100%)'
  },
  {
    primary: '#EC4899', // Pink
    secondary: '#DB2777',
    light: '#FCE7F3',
    dark: '#BE185D',
    gradient: 'linear-gradient(135deg, #EC4899 0%, #DB2777 100%)',
    hoverGradient: 'linear-gradient(135deg, #DB2777 0%, #BE185D 100%)'
  },
  {
    primary: '#14B8A6', // Teal
    secondary: '#0D9488',
    light: '#CCFBF1',
    dark: '#0F766E',
    gradient: 'linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)',
    hoverGradient: 'linear-gradient(135deg, #0D9488 0%, #0F766E 100%)'
  }
];

// Generate a deterministic color based on plan ID
export const getPlanColors = (planId: string): PlanColors => {
  // Use plan ID to generate a consistent color
  const hash = planId.split('').reduce((acc, char) => {
    return char.charCodeAt(0) + ((acc << 5) - acc);
  }, 0);
  
  const index = Math.abs(hash) % colorPalettes.length;
  return colorPalettes[index];
};

// Generate a random color palette
export const getRandomPlanColors = (): PlanColors => {
  const index = Math.floor(Math.random() * colorPalettes.length);
  return colorPalettes[index];
};

// Get theme-aware colors
export const getThemeAwareColors = (planId: string, isDark: boolean = false) => {
  const colors = getPlanColors(planId);
  
  return {
    ...colors,
    // Adjust colors for dark theme
    background: isDark ? colors.dark : colors.light,
    text: isDark ? '#FFFFFF' : colors.dark,
    border: isDark ? colors.primary : colors.secondary,
  };
};

// Generate a unique gradient for each plan
export const getPlanGradient = (planId: string, isHover: boolean = false): string => {
  const colors = getPlanColors(planId);
  return isHover ? colors.hoverGradient : colors.gradient;
};

// Get plan icon color
export const getPlanIconColor = (planId: string): string => {
  const colors = getPlanColors(planId);
  return colors.primary;
};

// Get plan chip color
export const getPlanChipColor = (planId: string): string => {
  const colors = getPlanColors(planId);
  return colors.primary;
};

// Get plan status color
export const getPlanStatusColor = (planId: string): 'primary' | 'secondary' | 'success' | 'error' | 'warning' | 'info' => {
  const colors = getPlanColors(planId);
  
  // Map colors to Material-UI color names
  if (colors.primary.includes('10B981') || colors.primary.includes('84CC16')) return 'success';
  if (colors.primary.includes('F59E0B') || colors.primary.includes('F97316')) return 'warning';
  if (colors.primary.includes('EF4444')) return 'error';
  if (colors.primary.includes('06B6D4') || colors.primary.includes('14B8A6')) return 'info';
  if (colors.primary.includes('8B5CF6') || colors.primary.includes('EC4899')) return 'secondary';
  
  return 'primary';
};
