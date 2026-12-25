import { Box, Button, Container, Stack } from '@mui/material';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import ThemeLanguageControls from '../../../app/layout/ThemeLanguageControls';
import BrandLogo from '../../../app/shared/components/BrandLogo';
import { useI18n } from '../../../app/i18n/i18nContext';
import { useAccount } from '../../../lib/hooks/useAccount';

interface LandingHeaderProps {
  storyHref?: string;
  featuresHref?: string;
}

export default function LandingHeader({
  storyHref = '#story',
  featuresHref = '#bento',
}: LandingHeaderProps) {
  const { t } = useI18n();
  const { currentUser } = useAccount();

  return (
    <Box
      component="header"
      sx={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--surface-navbar)',
        backdropFilter: 'blur(16px)',
        borderBottom: '1px solid var(--border-structural)',
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3 } }}>
        <Stack
          direction="row"
          sx={{ alignItems: 'center', justifyContent: 'space-between', height: 'var(--navbar-height)', gap: 1 }}
        >
          <Box
            component={Link}
            to={currentUser ? '/dashboard' : '/'}
            aria-label={t('brandName')}
            sx={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}
          >
            <BrandLogo size="md" />
          </Box>

          <Stack direction="row" spacing={{ xs: 0.75, sm: 1.25 }} sx={{ alignItems: 'center', flexShrink: 0 }}>
            <Button
              href={storyHref}
              size="small"
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                color: 'var(--text-secondary)',
                '&:hover': { color: 'var(--text-primary)' },
              }}
            >
              {t('homeNavStory')}
            </Button>

            <Button
              href={featuresHref}
              size="small"
              sx={{
                display: { xs: 'none', md: 'inline-flex' },
                color: 'var(--text-secondary)',
                '&:hover': { color: 'var(--text-primary)' },
              }}
            >
              {t('homeNavFeatures')}
            </Button>

            <Button
              component={Link}
              to="/ai"
              size="small"
              startIcon={<Sparkles size={14} />}
              sx={{
                display: { xs: 'none', sm: 'inline-flex' },
                color: 'var(--brand-secondary)',
                fontWeight: 700,
                px: 1.25,
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--brand-secondary-soft)',
                border: '1px solid var(--brand-secondary-border)',
                '&:hover': {
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--text-primary)',
                },
              }}
            >
              {t('navAi')}
            </Button>

            <ThemeLanguageControls />

            {currentUser ? (
              <Button
                component={Link}
                to="/dashboard"
                variant="contained"
                size="small"
                endIcon={<ArrowRight size={14} />}
                sx={{
                  px: { xs: 1.25, sm: 1.85 },
                  fontSize: { xs: '0.76rem', sm: '0.82rem' },
                  whiteSpace: 'nowrap',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                  {t('navLibrary')}
                </Box>
                <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                  {t('navLibrary').split(' ').pop()}
                </Box>
              </Button>
            ) : (
              <Stack direction="row" spacing={0.75}>
                <Button
                  component={Link}
                  to="/login"
                  size="small"
                  sx={{
                    display: { xs: 'none', sm: 'inline-flex' },
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                    px: 1.65,
                    whiteSpace: 'nowrap',
                    '&:hover': { borderColor: 'var(--border-strong)' },
                  }}
                >
                  {t('navLogin')}
                </Button>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  size="small"
                  sx={{
                    px: { xs: 1.35, sm: 1.85 },
                    fontSize: { xs: '0.78rem', sm: '0.82rem' },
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
        </Stack>
      </Container>
    </Box>
  );
}
