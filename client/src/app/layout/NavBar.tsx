import { AppBar, Box, Button, Container, LinearProgress, Stack, Toolbar, Tooltip } from '@mui/material';
import { BarChart3, Compass, Library, Sparkles } from 'lucide-react';
import { NavLink } from 'react-router';
import { Observer } from 'mobx-react-lite';
import { useStore } from '../../lib/hooks/useStore';
import { useAccount } from '../../lib/hooks/useAccount';
import { useI18n } from '../i18n/i18nContext';
import BrandLogo from '../shared/components/BrandLogo';
import UserMenu from './UserMenu';
import ThemeLanguageControls from './ThemeLanguageControls';

export default function NavBar() {
  const { uiStore } = useStore();
  const { currentUser } = useAccount();
  const { t } = useI18n();

  const navLinkSx = {
    position: 'relative',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 0.8,
    px: { xs: 1, sm: 1.25 },
    height: 'var(--navbar-height)',
    minWidth: { xs: 38, sm: 'auto' },
    textDecoration: 'none',
    fontSize: '0.86rem',
    fontWeight: 600,
    whiteSpace: 'nowrap',
    color: 'var(--text-secondary)',
    transition: 'color var(--duration-fast) var(--ease-standard)',
    '&::after': {
      content: '""',
      position: 'absolute',
      left: { xs: 8, sm: 10 },
      right: { xs: 8, sm: 10 },
      bottom: 0,
      height: 2,
      borderRadius: '2px 2px 0 0',
      backgroundColor: 'var(--brand-primary)',
      transform: 'scaleX(0)',
      transition: 'transform var(--duration-fast) var(--ease-standard)',
    },
    '&:hover': {
      color: 'var(--text-primary)',
    },
    '&.active': {
      color: 'var(--text-primary)',
      '& svg': {
        color: 'var(--brand-primary-text)',
      },
      '&::after': {
        transform: 'scaleX(1)',
      },
    },
  } as const;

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
      <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3 } }}>
        <Toolbar
          disableGutters
          sx={{
            minHeight: 'var(--navbar-height) !important',
            height: 'var(--navbar-height)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: { xs: 1, sm: 2 },
          }}
        >
          {/* Left: Brand + Primary Editorial Nav */}
          <Stack direction="row" spacing={{ xs: 1, sm: 2 }} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Box
              component={NavLink}
              to={currentUser ? '/dashboard' : '/'}
              aria-label={t('brandName')}
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                textDecoration: 'none',
                color: 'var(--text-primary)',
                flexShrink: 0,
                borderRadius: 'var(--radius-sm)',
              }}
            >
              <BrandLogo size="md" />
            </Box>

            {currentUser && (
              <>
                <Box
                  sx={{
                    width: '1px',
                    height: 20,
                    backgroundColor: 'var(--border-subtle)',
                    display: { xs: 'none', sm: 'block' },
                  }}
                />
                <Stack direction="row" spacing={{ xs: 0.25, sm: 0.75 }} sx={{ alignItems: 'center' }}>
                  <Tooltip title={t('navLibrary')} arrow>
                    <Box
                      component={NavLink}
                      to="/dashboard"
                      aria-label={t('navLibrary')}
                      sx={navLinkSx}
                    >
                      <Library size={16} strokeWidth={2} />
                      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                        {t('navLibrary')}
                      </Box>
                    </Box>
                  </Tooltip>

                  <Tooltip title={t('navExplore')} arrow>
                    <Box
                      component={NavLink}
                      to="/explore"
                      aria-label={t('navExplore')}
                      sx={navLinkSx}
                    >
                      <Compass size={16} strokeWidth={2} />
                      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                        {t('navExplore')}
                      </Box>
                    </Box>
                  </Tooltip>

                  <Tooltip title={t('navStats')} arrow>
                    <Box
                      component={NavLink}
                      to="/stats"
                      aria-label={t('navStats')}
                      sx={navLinkSx}
                    >
                      <BarChart3 size={16} strokeWidth={2} />
                      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                        {t('navStats')}
                      </Box>
                    </Box>
                  </Tooltip>

                  <Tooltip title={t('navAi')} arrow>
                    <Box
                      component={NavLink}
                      to="/ai"
                      aria-label={t('navAi')}
                      sx={navLinkSx}
                    >
                      <Sparkles size={16} strokeWidth={2} />
                      <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>
                        {t('navAi')}
                      </Box>
                    </Box>
                  </Tooltip>
                </Stack>
              </>
            )}
          </Stack>

          {/* Right: Compact Theme/Palette/Language controls + Account */}
          <Stack direction="row" spacing={{ xs: 0.85, sm: 1.25 }} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <ThemeLanguageControls />

            <Box
              sx={{
                width: '1px',
                height: 20,
                backgroundColor: 'var(--border-structural)',
                display: { xs: 'none', sm: 'block' },
              }}
            />

            {currentUser ? (
              <UserMenu />
            ) : (
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Button
                  component={NavLink}
                  to="/ai"
                  size="small"
                  startIcon={<Sparkles size={14} />}
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    color: 'var(--brand-secondary)',
                    px: 1.3,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    '&:hover': { backgroundColor: 'var(--brand-secondary-soft)' },
                    '&.active': { backgroundColor: 'var(--brand-secondary-soft)' },
                  }}
                >
                  {t('navAi')}
                </Button>
                <Button
                  component={NavLink}
                  to="/login"
                  size="small"
                  sx={{
                    color: 'var(--text-secondary)',
                    px: { xs: 1.1, sm: 1.5 },
                    minWidth: 'auto',
                    '&:hover': { color: 'var(--text-primary)', backgroundColor: 'var(--surface-subblock)' },
                    '&.active': { color: 'var(--text-primary)', backgroundColor: 'var(--surface-subblock)' },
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
                    px: { xs: 1.35, sm: 1.75 },
                    whiteSpace: 'nowrap',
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
                height: 2.5,
                backgroundColor: 'transparent',
                '& .MuiLinearProgress-bar': {
                  backgroundColor: 'var(--brand-primary)',
                },
              }}
            />
          ) : null
        }
      </Observer>
    </AppBar>
  );
}
