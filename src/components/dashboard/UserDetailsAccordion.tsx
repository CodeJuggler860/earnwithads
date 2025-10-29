'use client';

import { useState, useEffect } from 'react';
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Box,
  Chip,
  Avatar,
  Grid,
  Divider,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Card,
  CardContent,
} from '@mui/material';
import {
  ExpandMore,
  Person,
  Email,
  LocationOn,
  Star,
  TrendingUp,
  AccountBalance,
  PlayCircle,
  CalendarToday,
  CheckCircle,
  Info,
} from '@mui/icons-material';
import { UserProfile } from '@/lib/firebase-utils';
import { getPlanById } from '@/lib/firebase-utils';
import { Plan } from '@/data/plans';

interface UserDetailsAccordionProps {
  userProfile: UserProfile;
}

export default function UserDetailsAccordion({ userProfile }: UserDetailsAccordionProps) {
  const [expanded, setExpanded] = useState<string | false>('panel1');
  const [userPlan, setUserPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUserPlan = async () => {
      if (userProfile.planId) {
        setLoading(true);
        try {
          const plan = await getPlanById(userProfile.planId);
          setUserPlan(plan);
        } catch (error) {
          console.error('Error fetching user plan:', error);
        } finally {
          setLoading(false);
        }
      }
    };

    fetchUserPlan();
  }, [userProfile.planId]);

  const handleChange = (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpanded(isExpanded ? panel : false);
  };

  const getPlanColor = (planTitle: string) => {
    if (planTitle.toLowerCase().includes('basic')) return 'primary';
    if (planTitle.toLowerCase().includes('premium')) return 'success';
    if (planTitle.toLowerCase().includes('pro')) return 'warning';
    return 'info';
  };

  const getPlanIcon = (planTitle: string) => {
    if (planTitle.toLowerCase().includes('basic')) return <Star />;
    if (planTitle.toLowerCase().includes('premium')) return <TrendingUp />;
    if (planTitle.toLowerCase().includes('pro')) return <CheckCircle />;
    return <Info />;
  };

  return (
    <Box sx={{ width: '100%', mb: 4 }}>
      <Accordion 
        expanded={expanded === 'panel1'} 
        onChange={handleChange('panel1')}
        sx={{
          '&:before': { display: 'none' },
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          borderRadius: 2,
        }}
      >
        <AccordionSummary
          expandIcon={<ExpandMore />}
          sx={{
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            color: 'white',
            borderRadius: expanded === 'panel1' ? '8px 8px 0 0' : '8px',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar
              sx={{ 
                width: 48, 
                height: 48, 
                background: 'rgba(255, 255, 255, 0.2)',
                border: '2px solid rgba(255, 255, 255, 0.3)',
              }}
            >
              <Person sx={{ fontSize: 28 }} />
            </Avatar>
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                {userProfile.displayName || 'User'}
              </Typography>
              <Typography variant="body2" sx={{ opacity: 0.9 }}>
                {userProfile.email}
              </Typography>
            </Box>
          </Box>
        </AccordionSummary>
        
        <AccordionDetails sx={{ p: 3 }}>
          <Grid container spacing={3}>
            {/* Personal Information */}
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                Personal Information
              </Typography>
              <List dense>
                <ListItem>
                  <ListItemIcon>
                    <Person color="primary" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Display Name" 
                    secondary={userProfile.displayName || 'Not set'} 
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <Email color="primary" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Email" 
                    secondary={userProfile.email} 
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <LocationOn color="primary" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Country" 
                    secondary={userProfile.country || 'Not specified'} 
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <CalendarToday color="primary" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Member Since" 
                    secondary={userProfile.createdAt ? new Date(userProfile.createdAt.toDate()).toLocaleDateString() : 'N/A'} 
                  />
                </ListItem>
                <ListItem>
                  <ListItemIcon>
                    <CalendarToday color="primary" />
                  </ListItemIcon>
                  <ListItemText 
                    primary="Referred By" 
                    secondary={userProfile.joinedByRefCode ? userProfile.joinedByRefCode : 'N/A'} 
                  />
                </ListItem>
              </List>
            </Grid>

            {/* Plan Information */}
            <Grid item xs={12}>
              <Divider sx={{ my: 2 }} />
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 2, color: 'primary.main' }}>
                Current Plan
              </Typography>
              
              {loading ? (
                <Typography color="text.secondary">Loading plan details...</Typography>
              ) : userPlan ? (
                <Card sx={{ 
                  background: `linear-gradient(135deg, ${
                    getPlanColor(userPlan.title) === 'primary' ? '#3b82f6' : 
                    getPlanColor(userPlan.title) === 'success' ? '#10b981' : '#f59e0b'
                  } 0%, ${
                    getPlanColor(userPlan.title) === 'primary' ? '#8b5cf6' : 
                    getPlanColor(userPlan.title) === 'success' ? '#059669' : '#d97706'
                  } 100%)`,
                  color: 'white',
                }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2 }}>
                      <Avatar sx={{ 
                        background: 'rgba(255, 255, 255, 0.2)', 
                        width: 48, 
                        height: 48 
                      }}>
                        {getPlanIcon(userPlan.title)}
                      </Avatar>
                      <Box>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          {userPlan.title}
                        </Typography>
                        <Typography variant="body2" sx={{ opacity: 0.9 }}>
                          {userPlan.description}
                        </Typography>
                      </Box>
                    
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                        Price: Rs. {userPlan.price}
                      </Typography>
            
                  </CardContent>
                </Card>
              ) : (
                <Card sx={{ 
                  background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                  color: 'white',
                }}>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Avatar sx={{ 
                        background: 'rgba(255, 255, 255, 0.2)', 
                        width: 48, 
                        height: 48 
                      }}>
                        <Info />
                      </Avatar>
                      <Box>
                        <Typography variant="h5" sx={{ fontWeight: 'bold' }}>
                          No Active Plan
                        </Typography>
                        <Typography variant="body2" sx={{ opacity: 0.9 }}>
                          Purchase a plan to start earning more from ads and referrals
                        </Typography>
                      </Box>
                    </Box>
                  </CardContent>
                </Card>
              )}
            </Grid>
          </Grid>
        </AccordionDetails>
      </Accordion>
    </Box>
  );
}
