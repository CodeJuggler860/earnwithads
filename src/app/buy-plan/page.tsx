'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Box,
  Typography,
  Card,
  CardContent,
  Button,
  Chip,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Divider,
  Alert,
  CircularProgress,
  useTheme,
} from '@mui/material';
import {
  ExpandMore,
  Check,
  Star,
  TrendingUp,
  MonetizationOn,
  ShoppingCart,
  ArrowBack,
} from '@mui/icons-material';
import { useFirebase } from '@/contexts/FirebaseContext';
import { 
  PageLayout, 
  AuthStatus,
  UserBlockWrapper,
} from '@/components';
import { Plan } from '@/data/plans';
import { getPlans, signOutUser } from '@/lib/firebase-utils';
import { 
  getPlanColors, 
  getPlanGradient, 
  getPlanIconColor, 
  getPlanStatusColor,
  getThemeAwareColors 
} from '@/lib/plan-colors';

export default function BuyPlanPage() {
  const router = useRouter();
  const theme = useTheme();
  const { user, userProfile } = useFirebase();
  
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedPlan, setExpandedPlan] = useState<string | false>(false);

  useEffect(() => {
    if (user) {
      loadPlans();
    } else {
      router.push('/');
    }
  }, [user, router]);

  const loadPlans = async () => {
    setLoading(true);
    try {
      const fetchedPlans = await getPlans();
      // Sort plans by price in ascending order
      const sortedPlans = fetchedPlans.sort((a, b) => a.price - b.price);
      setPlans(sortedPlans);
    } catch (error) {
      console.error('Error loading plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBuyPlan = (plan: Plan) => {
    router.push(`/purchase/${plan.id}`);
  };

  const handleLogout = async () => {
    try {
      await signOutUser();
      router.push('/');
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  const handleAccordionChange = (planId: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedPlan(isExpanded ? planId : false);
  };

  const getPlanIcon = (plan: Plan) => {
    const iconColor = getPlanIconColor(plan.id);
    const iconStyle = { color: iconColor };
    
    if (plan.title.toLowerCase().includes('basic')) return <Star style={iconStyle} />;
    if (plan.title.toLowerCase().includes('premium')) return <TrendingUp style={iconStyle} />;
    if (plan.title.toLowerCase().includes('pro')) return <MonetizationOn style={iconStyle} />;
    return <Star style={iconStyle} />;
  };

  const getPlanChipColor = (plan: Plan) => {
    return getPlanStatusColor(plan.id);
  };

  if (loading) {
    return (
      <PageLayout title="Choose Your Plan">
        <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
          <CircularProgress size={60} />
        </Box>
      </PageLayout>
    );
  }

  return (
    <UserBlockWrapper>
      <PageLayout 
        title="Choose Your Plan"
        containerSx={{ 
          alignItems: 'flex-start', 
          justifyContent: 'flex-start',
          py: 6,
        }}
      >
        <Box sx={{ width: '100%' }}>
          {/* Header */}
          <Box sx={{ textAlign: 'center', mb: 6 }}>
            <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
              Choose Your Plan
            </Typography>
            <Typography variant="h6" color="text.secondary">
              Select the perfect plan to start earning money
            </Typography>
          </Box>

          {/* Plans List */}
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {plans.map((plan) => {
              const planColors = getPlanColors(plan.id);
              const isDark = theme.palette.mode === 'dark';
              const themeColors = getThemeAwareColors(plan.id, isDark);
              
              return (
                <Accordion
                  key={plan.id}
                  expanded={expandedPlan === plan.id}
                  onChange={handleAccordionChange(plan.id)}
                  sx={{
                    '&:before': { display: 'none' },
                    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
                    borderRadius: 2,
                    overflow: 'hidden',
                    border: `1px solid ${themeColors.border}`,
                    '&:hover': {
                      boxShadow: `0 8px 30px ${planColors.primary}20`,
                    },
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMore sx={{ color: 'white' }} />}
                    sx={{
                      background: getPlanGradient(plan.id),
                      color: 'white',
                      '&:hover': {
                        background: getPlanGradient(plan.id, true),
                      },
                      transition: 'all 0.3s ease',
                    }}
                  >
                    <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
                      {getPlanIcon(plan)}
                      <Box sx={{ ml: 2, flex: 1 }}>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          {plan.title}
                        </Typography>
                        <Typography variant="body1" sx={{ opacity: 0.9 }}>
                          Rs. {plan.price.toLocaleString()} - One-time payment
                        </Typography>
                      </Box>
                      <Chip
                        label={`Rs. ${plan.adsEarning.toLocaleString()}/ad`}
                        sx={{ 
                          bgcolor: 'rgba(255,255,255,0.2)', 
                          color: 'white',
                          fontWeight: 'bold',
                          backdropFilter: 'blur(10px)',
                          border: '1px solid rgba(255,255,255,0.3)',
                        }}
                      />
                    </Box>
                  </AccordionSummary>

                  <AccordionDetails sx={{ p: 4 }}>
                    {/* Plan Description */}
                    <Box sx={{ mb: 4 }}>
                      <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
                        {plan.description}
                      </Typography>
                    </Box>

                    {/* Earning Stats */}
                    <Box sx={{ mb: 4 }}>
                      <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2 }}>
                        Earning Potential
                      </Typography>
                      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)' }, gap: 2, mb: 3 }}>
                        <Card sx={{ 
                          p: 2, 
                          textAlign: 'center',
                          background: `${planColors.light}20`,
                          border: `1px solid ${planColors.primary}30`,
                        }}>
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: planColors.primary }}>
                            Rs. {plan.adsEarning.toLocaleString()}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Per Ad Watched
                          </Typography>
                        </Card>
                        <Card sx={{ 
                          p: 2, 
                          textAlign: 'center',
                          background: `${planColors.secondary}20`,
                          border: `1px solid ${planColors.secondary}30`,
                        }}>
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: planColors.secondary }}>
                            Rs. {plan.refEarning.toLocaleString()}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Direct Referral
                          </Typography>
                        </Card>
                        <Card sx={{ 
                          p: 2, 
                          textAlign: 'center',
                          background: `${planColors.dark}20`,
                          border: `1px solid ${planColors.dark}30`,
                        }}>
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: planColors.dark }}>
                            {plan.indirectEarningLevels} Levels
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Indirect Earnings
                          </Typography>
                        </Card>
                        <Card sx={{ 
                          p: 2, 
                          textAlign: 'center',
                          background: `${planColors.dark}20`,
                          border: `1px solid ${planColors.dark}30`,
                        }}>
                          <Typography variant="h6" sx={{ fontWeight: 'bold', color: planColors.dark }}>
                            {plan.minWithdrawalLimit}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            Minimum Withdrawal Limmit 
                          </Typography>
                        </Card>
                      </Box>

                      {/* Indirect Earning Levels */}
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                          Indirect Earning Levels
                        </Typography>
                        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                          {plan.indirectEarningPercentages.map((percentage, index) => (
                            <Chip
                              key={index}
                              label={`Level ${index + 1}: ${percentage}%`}
                              size="small"
                              color={getPlanChipColor(plan)}
                              variant="outlined"
                              sx={{
                                borderColor: planColors.primary,
                                color: planColors.primary,
                                '&:hover': {
                                  backgroundColor: `${planColors.primary}10`,
                                },
                              }}
                            />
                          ))}
                        </Box>
                      </Box>
                    </Box>
                    {/* Minimum Withdrawal */}
                   
                    {/* Features */}
                    <Box sx={{ mb: 3 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 2 }}>
                        Plan Features
                      </Typography>
                      <List dense>
                        {plan.features.map((feature, index) => (
                          <ListItem key={index} sx={{ px: 0 }}>
                            <ListItemIcon sx={{ minWidth: 32 }}>
                              <Check sx={{ color: planColors.primary }} fontSize="small" />
                            </ListItemIcon>
                            <ListItemText 
                              primary={feature}
                              primaryTypographyProps={{ variant: 'body2' }}
                            />
                          </ListItem>
                        ))}
                      </List>
                    </Box>

                    <Divider sx={{ my: 2 }} />

                    {/* Action Buttons */}
                    <Box>
                      <Button
                        variant="contained"
                        startIcon={<ShoppingCart />}
                        onClick={() => handleBuyPlan(plan)}
                        sx={{
                          width: '100%',
                          background: getPlanGradient(plan.id),
                          '&:hover': {
                            background: getPlanGradient(plan.id, true),
                            transform: 'translateY(-2px)',
                            boxShadow: `0 8px 25px ${planColors.primary}40`,
                          },
                          transition: 'all 0.3s ease',
                          fontWeight: 'bold',
                          fontSize: '1.1rem',
                          py: 1.5,
                        }}
                      >
                        Buy Now
                      </Button>
                    </Box>
                  </AccordionDetails>
                </Accordion>
              );
            })}
          </Box>

        
        </Box>
      </PageLayout>
    </UserBlockWrapper>
  );
}
