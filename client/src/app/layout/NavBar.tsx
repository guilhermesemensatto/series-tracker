import { AppBar, Box, Button, Container, LinearProgress, Stack, Toolbar, Typography } from '@mui/material';
import { BarChart3, Clapperboard, Library } from 'lucide-react';
import { NavLink } from 'react-router';
import { Observer } from 'mobx-react-lite';
import { useStore } from '../../lib/hooks/useStore';
import { useAccount } from '../../lib/hooks/useAccount';
import { useI18n } from '../i18n/i18nContext';
import UserMenu from './UserMenu';
import ThemeLanguageControls from './ThemeLanguageControls';

export default function NavBar() {
  const { uiStore } = useStore();
  const { currentUser } = useAccount();
  const { t } = useI18n();

  return (
    <AppBar
      position="sticky"
      elevation={0}
      sx={{
        top: 0,
        zIndex: 1100,
        backgroundColor: 'var(--surface-navbar)',
        backdropFilter: 'blur(14px)',
        border: 'none',
        borderBottom: '1px solid var(--border-structural)',
        boxShadow: 'none',
        color: 'var(--text-primary)',
      }}
    >
      <Container maxWidth="xl">
        <Toolbar
          disableGutters
          sx={{
            minHeight: 'var(--navbar-height) !important',
            height: 'var(--navbar-height)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          {/* Left: Brand + Primary Nav */}
          <Stack direction="row" spacing={{ xs: 1.5, md: 3 }} sx={{ alignItems: "center" }}>
            <Box
              component={NavLink}
              to={currentUser ? '/dashboard' : '/'}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 1.25,
                textDecoration: 'none',
                color: 'var(--text-primary)',
              }}
            >
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: 'var(--radius-sm)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  boxShadow: '0 4px 12px var(--brand-primary-soft)',
                }}
              >
                <Clapperboard size={18} strokeWidth={2.2} />
              </Box>
              <Typography
                variant="h6"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: { xs: '1.02rem', sm: '1.12rem' },
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                }}
              >
                {t('brandName')}
              </Typography>
            </Box>

            {currentUser && (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <Box
                  component={NavLink}
                  to="/dashboard"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.85,
                    px: { xs: 1.1, md: 1.5 },
                    py: 0.75,
                    borderRadius: 'var(--radius-pill)',
                    textDecoration: 'none',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    border: '1px solid transparent',
                    transition: 'all 0.16s var(--ease-standard)',
                    '&:hover': {
                      color: 'var(--text-primary)',
                      backgroundColor: 'var(--surface-subblock)',
                    },
                    '&.active': {
                      color: 'var(--brand-secondary)',
                      backgroundColor: 'var(--brand-secondary-soft)',
                      borderColor: 'var(--brand-secondary-border)',
                    },
                  }}
                >
                  <Library size={16} />
                  <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                    {t('navLibrary')}
                  </Box>
                </Box>

                <Box
                  component={NavLink}
                  to="/stats"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.85,
                    px: { xs: 1.1, md: 1.5 },
                    py: 0.75,
                    borderRadius: 'var(--radius-pill)',
                    textDecoration: 'none',
                    fontSize: '0.86rem',
                    fontWeight: 600,
                    color: 'var(--text-secondary)',
                    border: '1px solid transparent',
                    transition: 'all 0.16s var(--ease-standard)',
                    '&:hover': {
                      color: 'var(--text-primary)',
                      backgroundColor: 'var(--surface-subblock)',
                    },
                    '&.active': {
                      color: 'var(--brand-secondary)',
                      backgroundColor: 'var(--brand-secondary-soft)',
                      borderColor: 'var(--brand-secondary-border)',
                    },
                  }}
                >
                  <BarChart3 size={16} />
                  <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                    {t('navStats')}
                  </Box>
                </Box>
              </Stack>
            )}
          </Stack>

          {/* Right: Quick Theme/Palette/Language controls + Account */}
          <Stack direction="row" spacing={{ xs: 1, sm: 1.5 }} sx={{ alignItems: "center" }}>
            <ThemeLanguageControls />

            <Box
              sx={{
                width: '1px',
                height: 22,
                backgroundColor: 'var(--border-structural)',
                display: { xs: 'none', sm: 'block' },
              }}
            />

            {currentUser ? (
              <UserMenu />
            ) : (
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <Button
                  component={NavLink}
                  to="/login"
                  size="small"
                  sx={{
                    color: 'var(--text-secondary)',
                    px: 1.5,
                    '&:hover': { color: 'var(--text-primary)', backgroundColor: 'var(--surface-subblock)' },
                    '&.active': { color: 'var(--brand-secondary)', backgroundColor: 'var(--brand-secondary-soft)' },
                  }}
                >
                  {t('navLogin')}
                </Button>
                <Button
                  component={NavLink}
                  to="/register"
                  variant="contained"
                  size="small"
                  sx={{
                    px: 1.75,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('navRegister')}
                </Button>
              </Stack>
            )}
          </Stack>
        </Toolbar>
      </Container>

      <Observer>
        {() =>
          uiStore.isLoading ? (
            <LinearProgress
              sx={{
                position: 'absolute',
                bottom: 0,
                left: 0,
                right: 0,
                height: 3,
                backgroundColor: 'transparent',
                '& .MuiLinearProgress-bar': {
                  backgroundColor: 'var(--brand-secondary)',
                },
              }}
            />
          ) : null
        }
      </Observer>
    </AppBar>
  );
}
