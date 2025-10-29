'use client';

import { ThemeToggle } from '@/components/ThemeToggle';
import { AuthStatus } from '@/components/AuthStatus';
import {
  Box,
  Container,
  Typography,
  Button,
  Card,
  CardContent,
  TextField,
  FormControlLabel,
  Checkbox,
  Alert,
  Grid,
  Paper,
  Chip,
  Stack,
  Divider,
  CssBaseline,
} from '@mui/material';
import {
  Palette,
  Dashboard,
  Input,
  DarkMode,
} from '@mui/icons-material';

export default function ThemesPage() {
  return (
    <>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh' }}>
        {/* Header */}
        <Paper
          elevation={0}
          sx={{
            backdropFilter: 'blur(10px)',
            backgroundColor: 'rgba(255, 255, 255, 0.8)',
            borderBottom: '1px solid rgba(229, 231, 235, 0.5)',
            position: 'sticky',
            top: 0,
            zIndex: 50,
            '&.dark': {
              backgroundColor: 'rgba(17, 24, 39, 0.8)',
              borderBottom: '1px solid rgba(55, 65, 81, 0.5)',
            },
          }}
        >
          <Container maxWidth="xl">
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                py: 2,
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: 2,
                  }}
                >
                  <Typography variant="h6" sx={{ color: 'white', fontWeight: 'bold' }}>
                    T
                  </Typography>
                </Box>
                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 'bold',
                    background: 'linear-gradient(135deg, #1f2937 0%, #6b7280 100%)',
                    backgroundClip: 'text',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    '&.dark': {
                      background: 'linear-gradient(135deg, #ffffff 0%, #d1d5db 100%)',
                      backgroundClip: 'text',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    },
                  }}
                >
                  Theme Demo
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', items: 'center', gap: 2 }}>
                <AuthStatus />
                <ThemeToggle />
              </Box>
            </Box>
          </Container>
        </Paper>

        {/* Main Content */}
        <Container maxWidth="xl" sx={{ py: 6 }}>
          {/* Hero Section */}
          <Box sx={{ textAlign: 'center', mb: 10 }}>
            <Chip
              icon={<Palette />}
              label="✨ Theme Switching Demo"
              sx={{
                mb: 3,
                backgroundColor: 'primary.100',
                color: 'primary.800',
                '&.dark': {
                  backgroundColor: 'primary.900',
                  color: 'primary.200',
                },
              }}
            />
            <Typography variant="h2" sx={{ fontWeight: 'bold', mb: 3, lineHeight: 1.2 }}>
              Beautiful{' '}
              <Box
                component="span"
                sx={{
                  background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                  backgroundClip: 'text',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                Dark & Light
              </Box>{' '}
              Themes
            </Typography>
            <Typography variant="h5" sx={{ color: 'text.secondary', mb: 4, maxWidth: 600, mx: 'auto' }}>
              A modern, polished demonstration of theme switching with MUI components
            </Typography>
          </Box>

          {/* Color Palette */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Color Palette
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Consistent colors that work beautifully in both themes
              </Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }, gap: 3 }}>
              {[
                { 
                  color: 'linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)', 
                  label: 'Blue', 
                  subtitle: 'Primary' 
                },
                { 
                  color: 'linear-gradient(135deg, #10B981 0%, #059669 100%)', 
                  label: 'Green', 
                  subtitle: 'Success' 
                },
                { 
                  color: 'linear-gradient(135deg, #EF4444 0%, #DC2626 100%)', 
                  label: 'Red', 
                  subtitle: 'Error' 
                },
                { 
                  color: 'linear-gradient(135deg, #F59E0B 0%, #D97706 100%)', 
                  label: 'Yellow', 
                  subtitle: 'Warning' 
                },
              ].map((item, index) => (
                <Card
                  key={index}
                  sx={{
                    background: item.color,
                    color: 'white',
                    p: 3,
                    textAlign: 'center',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-4px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 1 }}>
                    {item.label}
                  </Typography>
                  <Typography variant="body2" sx={{ opacity: 0.9 }}>
                    {item.subtitle}
                  </Typography>
                </Card>
              ))}
            </Box>
          </Box>

          {/* Typography */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Typography
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Clean, readable text hierarchy
              </Typography>
            </Box>
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Stack spacing={3}>
                  <Typography variant="h1">Heading 1 - Large Title</Typography>
                  <Typography variant="h2">Heading 2 - Section Title</Typography>
                  <Typography variant="h3">Heading 3 - Subsection</Typography>
                  <Typography variant="body1">
                    This is a large paragraph with excellent readability. The text should be easy to read in both light and dark modes with proper line height and spacing.
                  </Typography>
                  <Typography variant="body2">
                    This is regular body text with optimal contrast and spacing for the best reading experience. It maintains good readability across all devices and themes.
                  </Typography>
                  <Typography variant="caption">
                    This is small text, often used for captions, metadata, or secondary information that doesn't need to be as prominent.
                  </Typography>
                </Stack>
              </CardContent>
            </Card>
          </Box>

          {/* Cards */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Cards
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Modern card components with proper spacing
              </Typography>
            </Box>
            <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, 1fr)' }, gap: 4 }}>
              <Box>
                <Card
                  sx={{
                    p: 4,
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 3,
                      }}
                    >
                      <Dashboard sx={{ color: 'white' }} />
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'semibold', mb: 2 }}>
                      Feature Card
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
                      This card demonstrates proper padding, margins, and borders that adapt beautifully to the current theme with smooth hover effects.
                    </Typography>
                    <Button
                      variant="contained"
                      sx={{
                        background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                        },
                      }}
                    >
                      Get Started
                    </Button>
                  </CardContent>
                </Card>
              </Box>
              <Box>
                <Card
                  sx={{
                    p: 4,
                    cursor: 'pointer',
                    transition: 'all 0.3s ease',
                    '&:hover': {
                      transform: 'translateY(-8px)',
                      boxShadow: 4,
                    },
                  }}
                >
                  <CardContent sx={{ p: 0 }}>
                    <Box
                      sx={{
                        width: 48,
                        height: 48,
                        background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        mb: 3,
                      }}
                    >
                      <Dashboard sx={{ color: 'white' }} />
                    </Box>
                    <Typography variant="h5" sx={{ fontWeight: 'semibold', mb: 2 }}>
                      Success Card
                    </Typography>
                    <Typography variant="body1" sx={{ color: 'text.secondary', mb: 3 }}>
                      Cards provide a clean, organized way to present content with consistent spacing and visual hierarchy that scales beautifully.
                    </Typography>
                    <Button
                      variant="contained"
                      color="secondary"
                      sx={{
                        background: 'linear-gradient(135deg, #6b7280 0%, #4b5563 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #4b5563 0%, #374151 100%)',
                        },
                      }}
                    >
                      Learn More
                    </Button>
                  </CardContent>
                </Card>
              </Box>
            </Box>
          </Box>

          {/* Form Elements */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Form Elements
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Beautiful, accessible form components
              </Typography>
            </Box>
            <Box sx={{ maxWidth: 600, mx: 'auto' }}>
              <Card>
                <CardContent sx={{ p: 4 }}>
                  <Stack spacing={4}>
                    <TextField
                      fullWidth
                      label="Email Address"
                      placeholder="Enter your email"
                      variant="outlined"
                    />
                    <TextField
                      fullWidth
                      select
                      label="Select Plan"
                      defaultValue="basic"
                      variant="outlined"
                    >
                      <option value="basic">Basic Plan</option>
                      <option value="pro">Pro Plan</option>
                      <option value="enterprise">Enterprise Plan</option>
                    </TextField>
                    <FormControlLabel
                      control={<Checkbox defaultChecked />}
                      label="Subscribe to our newsletter"
                    />
                    <Button
                      fullWidth
                      variant="contained"
                      size="large"
                      sx={{
                        background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                        '&:hover': {
                          background: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
                        },
                      }}
                    >
                      Submit Form
                    </Button>
                  </Stack>
                </CardContent>
              </Card>
            </Box>
          </Box>

          {/* Buttons */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Buttons
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Interactive button styles for different actions
              </Typography>
            </Box>
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Stack direction="row" spacing={2} flexWrap="wrap" justifyContent="center">
                  <Button variant="contained" color="primary">
                    Primary
                  </Button>
                  <Button variant="contained" color="secondary">
                    Secondary
                  </Button>
                  <Button variant="contained" color="success">
                    Success
                  </Button>
                  <Button variant="contained" color="error">
                    Danger
                  </Button>
                  <Button variant="outlined">
                    Outline
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Box>

          {/* Alerts */}
          <Box sx={{ mb: 10 }}>
            <Box sx={{ textAlign: 'center', mb: 6 }}>
              <Typography variant="h3" sx={{ fontWeight: 'bold', mb: 2 }}>
                Alerts
              </Typography>
              <Typography variant="h6" sx={{ color: 'text.secondary' }}>
                Contextual feedback messages
              </Typography>
            </Box>
            <Stack spacing={2}>
              <Alert severity="info" icon={<Input />}>
                This is an info alert with blue styling and an icon.
              </Alert>
              <Alert severity="success">
                This is a success alert with green styling and an icon.
              </Alert>
              <Alert severity="warning">
                This is a warning alert with yellow styling and an icon.
              </Alert>
              <Alert severity="error">
                This is an error alert with red styling and an icon.
              </Alert>
            </Stack>
          </Box>

          {/* Footer */}
          <Box sx={{ textAlign: 'center', pt: 6 }}>
            <Divider sx={{ mb: 6 }} />
            <Card>
              <CardContent sx={{ p: 4 }}>
                <Box
                  sx={{
                    width: 64,
                    height: 64,
                    background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    mx: 'auto',
                    mb: 3,
                    boxShadow: 2,
                  }}
                >
                  <DarkMode sx={{ color: 'white', fontSize: 32 }} />
                </Box>
                <Typography variant="h5" sx={{ fontWeight: 'semibold', mb: 2 }}>
                  Theme Demo Complete
                </Typography>
                <Typography variant="body1" sx={{ color: 'text.secondary' }}>
                  Switch between light and dark modes using the toggle in the header to see the beautiful theme transitions
                </Typography>
              </CardContent>
            </Card>
          </Box>
        </Container>
      </Box>
    </>
  );
}
