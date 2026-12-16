import { Box, Button, Container, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clapperboard,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { Link } from 'react-router';
import ThemeLanguageControls from '../../app/layout/ThemeLanguageControls';
import { useI18n } from '../../app/i18n/i18nContext';
import { useAccount } from '../../lib/hooks/useAccount';

const SHOWCASE_POSTERS = [
  {
    title: 'Breaking Bad',
    year: '2008',
    poster: 'https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    statusKey: 'statusCompleted' as const,
    statusColor: 'var(--status-completed-fg)',
    statusBorder: 'var(--status-completed-border)',
    progress: '62/62',
    pct: 100,
    rating: '5.0',
  },
  {
    title: 'The Boys',
    year: '2019',
    poster: 'https://image.tmdb.org/t/p/w500/2zmTngn1tYC1AvfnrFLhxeD82hz.jpg',
    statusKey: 'statusWatching' as const,
    statusColor: 'var(--status-watching-fg)',
    statusBorder: 'var(--status-watching-border)',
    progress: '32/40',
    pct: 80,
    rating: '4.5',
  },
  {
    title: 'Better Call Saul',
    year: '2015',
    poster: 'https://image.tmdb.org/t/p/w500/fC2HDm5t0kHl7mTm7jxMR31b7by.jpg',
    statusKey: 'statusCompleted' as const,
    statusColor: 'var(--status-completed-fg)',
    statusBorder: 'var(--status-completed-border)',
    progress: '63/63',
    pct: 100,
    rating: '5.0',
  },
  {
    title: 'Rick and Morty',
    year: '2013',
    poster: 'https://image.tmdb.org/t/p/w500/gdIrmf2DdY5mgN6ycVP0XlzKzbE.jpg',
    statusKey: 'statusPlanToWatch' as const,
    statusColor: 'var(--status-plan-fg)',
    statusBorder: 'var(--status-plan-border)',
    progress: '14/71',
    pct: 20,
    rating: '4.0',
  },
];

export default function HomePage() {
  const { t } = useI18n();
  const { currentUser } = useAccount();

  const features = [
    {
      icon: CheckCircle2,
      title: t('homeFeat1Title'),
      desc: t('homeFeat1Desc'),
      fg: 'var(--status-completed-fg)',
      bg: 'var(--status-completed-bg)',
      border: 'var(--status-completed-border)',
    },
    {
      icon: Search,
      title: t('homeFeat2Title'),
      desc: t('homeFeat2Desc'),
      fg: 'var(--brand-secondary)',
      bg: 'var(--brand-secondary-soft)',
      border: 'var(--brand-secondary-border)',
    },
    {
      icon: BarChart3,
      title: t('homeFeat3Title'),
      desc: t('homeFeat3Desc'),
      fg: 'var(--brand-primary-text)',
      bg: 'var(--brand-primary-soft)',
      border: 'var(--brand-primary-border)',
    },
  ];

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--surface-canvas)',
        color: 'var(--text-primary)',
        overflowX: 'hidden',
      }}
    >
      {/* Unified Landing Header with Easy-Access Theme, Palette & Language Controls */}
      <Box
        component="header"
        sx={{
          position: 'sticky',
          top: 0,
          zIndex: 100,
          backgroundColor: 'var(--surface-navbar)',
          backdropFilter: 'blur(14px)',
          borderBottom: '1px solid var(--border-structural)',
        }}
      >
        <Container maxWidth="xl">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ height: 'var(--navbar-height)' }}
          >
            <Stack direction="row" alignItems="center" spacing={1.25}>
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
                }}
              >
                <Clapperboard size={18} strokeWidth={2.2} />
              </Box>
              <Typography
                variant="h6"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                }}
              >
                {t('brandName')}
              </Typography>
            </Stack>

            <Stack direction="row" alignItems="center" spacing={{ xs: 1, sm: 1.5 }}>
              <Button
                href="#features"
                size="small"
                sx={{
                  display: { xs: 'none', md: 'inline-flex' },
                  color: 'var(--text-secondary)',
                  '&:hover': { color: 'var(--text-primary)' },
                }}
              >
                {t('homeNavFeatures')}
              </Button>

              <ThemeLanguageControls />

              {currentUser ? (
                <Button
                  component={Link}
                  to="/dashboard"
                  variant="contained"
                  size="small"
                  endIcon={<ArrowRight size={15} />}
                  sx={{
                    px: 2,
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('navLibrary')}
                </Button>
              ) : (
                <Stack direction="row" spacing={1}>
                  <Button
                    component={Link}
                    to="/login"
                    size="small"
                    sx={{
                      display: { xs: 'none', sm: 'inline-flex' },
                      color: 'var(--text-primary)',
                      backgroundColor: 'var(--surface-subblock)',
                      border: '1px solid var(--border-structural)',
                      px: 1.75,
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
                      px: 2,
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

      {/* Hero Section */}
      <Box
        sx={{
          position: 'relative',
          pt: { xs: 7, md: 10 },
          pb: { xs: 7, md: 9 },
          background:
            'radial-gradient(ellipse 65% 50% at 50% 0%, var(--brand-primary-soft) 0%, transparent 70%)',
        }}
      >
        <Container maxWidth="lg" sx={{ textAlign: 'center' }}>
          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.85,
              px: 1.75,
              py: 0.65,
              mb: 3,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--surface-card)',
              border: '1px solid var(--brand-secondary-border)',
              color: 'var(--brand-secondary)',
              fontSize: '0.72rem',
              fontWeight: 800,
              letterSpacing: '0.09em',
            }}
          >
            <Sparkles size={13} />
            {t('homeBadge')}
          </Box>

          <Typography
            variant="h1"
            component="h1"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: { xs: '2.25rem', sm: '3.25rem', md: '4rem' },
              lineHeight: 1.08,
              letterSpacing: '-0.035em',
              color: 'var(--text-primary)',
              maxWidth: 840,
              mx: 'auto',
            }}
          >
            {t('homeHeroTitle1')}{' '}
            <Box component="span" sx={{ color: 'var(--brand-primary-text)' }}>
              {t('homeHeroTitle2')}
            </Box>
          </Typography>

          <Typography
            variant="h6"
            sx={{
              mt: 2.5,
              mb: 4.5,
              maxWidth: 660,
              mx: 'auto',
              fontWeight: 400,
              fontSize: { xs: '1rem', md: '1.14rem' },
              lineHeight: 1.65,
              color: 'var(--text-secondary)',
            }}
          >
            {t('homeHeroSubtitle')}
          </Typography>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="center"
            alignItems="center"
            spacing={1.5}
          >
            {currentUser ? (
              <Button
                component={Link}
                to="/dashboard"
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={18} />}
                sx={{
                  px: 4,
                  py: 1.45,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '1rem',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {t('homeCtaDashboard')}
              </Button>
            ) : (
              <>
                <Button
                  component={Link}
                  to="/register"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowRight size={18} />}
                  sx={{
                    px: 4,
                    py: 1.45,
                    borderRadius: 'var(--radius-md)',
                    fontSize: '1rem',
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }}
                >
                  {t('homeCtaPrimary')}
                </Button>
                <Button
                  component={Link}
                  to="/login"
                  variant="outlined"
                  size="large"
                  sx={{
                    px: 3.5,
                    py: 1.45,
                    borderRadius: 'var(--radius-md)',
                    fontSize: '1rem',
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--surface-card)',
                    color: 'var(--text-primary)',
                    '&:hover': { backgroundColor: 'var(--surface-card-hover)' },
                  }}
                >
                  {t('homeCtaSecondary')}
                </Button>
              </>
            )}
          </Stack>

          {/* Clean 4-Poster Cinematic Preview Grid (Strict 2:3, Zero Clipped Badges) */}
          <Box
            className="dual-cue-card"
            sx={{
              mt: { xs: 6, md: 8 },
              p: { xs: 2, sm: 3 },
              textAlign: 'left',
            }}
          >
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
                gap: 2.25,
              }}
            >
              {SHOWCASE_POSTERS.map((item) => (
                <Box
                  key={item.title}
                  sx={{
                    borderRadius: 'var(--radius-md)',
                    overflow: 'hidden',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                  }}
                >
                  <Box sx={{ position: 'relative', width: '100%', aspectRatio: '2 / 3', overflow: 'hidden' }}>
                    <img
                      src={item.poster}
                      alt={item.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                    <Box
                      sx={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        px: 0.9,
                        py: 0.35,
                        borderRadius: 'var(--radius-pill)',
                        backgroundColor: 'var(--scrim-poster-top)',
                        border: `1px solid ${item.statusBorder}`,
                        color: '#f8fafc',
                        fontSize: '0.67rem',
                        fontWeight: 700,
                      }}
                    >
                      {t(item.statusKey)}
                    </Box>

                    <Box
                      className="tabular-nums"
                      sx={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.35,
                        px: 0.75,
                        py: 0.3,
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: 'var(--scrim-poster-top)',
                        border: '1px solid rgba(251, 191, 36, 0.45)',
                        color: 'var(--accent-rating)',
                        fontSize: '0.68rem',
                        fontWeight: 800,
                      }}
                    >
                      <Star size={10} fill="currentColor" />
                      {item.rating}
                    </Box>

                    <Box
                      sx={{
                        position: 'absolute',
                        left: 0,
                        right: 0,
                        bottom: 0,
                        height: 4,
                        backgroundColor: 'rgba(255,255,255,0.2)',
                      }}
                    >
                      <Box
                        sx={{
                          height: '100%',
                          width: `${item.pct}%`,
                          backgroundColor: item.statusColor,
                        }}
                      />
                    </Box>
                  </Box>

                  <Box sx={{ p: 1.25 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography variant="body2" fontWeight={700} noWrap sx={{ color: 'var(--text-primary)' }}>
                        {item.title}
                      </Typography>
                      <Typography variant="caption" className="tabular-nums" fontWeight={700} sx={{ color: 'var(--text-secondary)' }}>
                        {item.progress}
                      </Typography>
                    </Stack>
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Box id="features" sx={{ py: { xs: 7, md: 9 }, borderTop: '1px solid var(--border-subtle)' }}>
        <Container maxWidth="lg">
          <Box sx={{ textAlign: 'center', mb: 5 }}>
            <Typography
              variant="h4"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                color: 'var(--text-primary)',
              }}
            >
              {t('homeFeaturesHeading')}
            </Typography>
            <Typography variant="body1" sx={{ color: 'var(--text-secondary)', mt: 1, maxWidth: 620, mx: 'auto' }}>
              {t('homeFeaturesSub')}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 2.5,
            }}
          >
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Box key={feat.title} className="dual-cue-card" sx={{ p: 3 }}>
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: feat.bg,
                      color: feat.fg,
                      border: `1px solid ${feat.border}`,
                      mb: 2,
                    }}
                  >
                    <Icon size={22} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)', mb: 1 }}
                  >
                    {feat.title}
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
                    {feat.desc}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </Container>
      </Box>

      {/* Final CTA & Footer */}
      <Box sx={{ mt: 'auto', pt: 4, pb: 5, borderTop: '1px solid var(--border-structural)', backgroundColor: 'var(--surface-card)' }}>
        <Container maxWidth="lg" sx={{ textAlign: 'center' }}>
          <Typography
            variant="h4"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              color: 'var(--text-primary)',
              mb: 2.5,
            }}
          >
            {t('homeFinalTitle')}
          </Typography>
          <Button
            component={Link}
            to={currentUser ? '/dashboard' : '/register'}
            variant="contained"
            size="large"
            endIcon={<ArrowRight size={18} />}
            sx={{
              px: 4,
              py: 1.35,
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
            }}
          >
            {currentUser ? t('homeCtaDashboard') : t('homeFinalCta')}
          </Button>
          <Typography variant="caption" sx={{ display: 'block', mt: 4, color: 'var(--text-muted)' }}>
            © {new Date().getFullYear()} {t('homeFooter')}
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
