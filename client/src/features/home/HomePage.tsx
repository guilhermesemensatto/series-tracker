import { Box, Button, Container, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Search,
  Star,
} from 'lucide-react';
import { Link } from 'react-router';
import ThemeLanguageControls from '../../app/layout/ThemeLanguageControls';
import BrandLogo from '../../app/shared/components/BrandLogo';
import { useI18n } from '../../app/i18n/i18nContext';
import { useAccount } from '../../lib/hooks/useAccount';

const SHOWCASE_POSTERS = [
  {
    title: 'Breaking Bad',
    year: '2008',
    poster: 'https://image.tmdb.org/t/p/w500/ztkUQFLlC19CCMYHW9o1zWhJRNq.jpg',
    statusKey: 'statusCompleted' as const,
    statusColor: 'var(--status-completed-fg)',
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
    },
    {
      icon: Search,
      title: t('homeFeat2Title'),
      desc: t('homeFeat2Desc'),
      fg: 'var(--brand-secondary)',
      bg: 'var(--brand-secondary-soft)',
    },
    {
      icon: BarChart3,
      title: t('homeFeat3Title'),
      desc: t('homeFeat3Desc'),
      fg: 'var(--brand-primary-text)',
      bg: 'var(--brand-primary-soft)',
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
      {/* Clean Sticky Header — Zero Overflow on 390px Mobile */}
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

      {/* Editorial Hero Section — Calibrated so Showcase fits comfortably above the 900px fold */}
      <Box
        sx={{
          position: 'relative',
          pt: { xs: 4, md: 5.25 },
          pb: { xs: 5, md: 6.5 },
          background:
            'radial-gradient(ellipse 60% 42% at 50% 0%, var(--brand-primary-soft) 0%, transparent 72%)',
        }}
      >
        <Container maxWidth="lg" sx={{ textAlign: 'center', px: { xs: 2, sm: 3 } }}>
          <Typography
            variant="caption"
            sx={{
              display: 'inline-block',
              mb: 1.5,
              color: 'var(--brand-secondary)',
              fontSize: '0.72rem',
              fontWeight: 700,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
            }}
          >
            {t('homeBadge')}
          </Typography>

          <Typography
            variant="h1"
            component="h1"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: { xs: '2rem', sm: '2.75rem', md: '3.2rem' },
              lineHeight: 1.09,
              letterSpacing: '-0.03em',
              color: 'var(--text-primary)',
              maxWidth: 760,
              mx: 'auto',
            }}
          >
            {t('homeHeroTitle1')}{' '}
            <Box component="span" sx={{ color: 'var(--brand-primary-text)' }}>
              {t('homeHeroTitle2')}
            </Box>
          </Typography>

          <Typography
            variant="body1"
            sx={{
              mt: 1.75,
              mb: 3,
              maxWidth: 600,
              mx: 'auto',
              fontSize: { xs: '0.95rem', md: '1.04rem' },
              lineHeight: 1.6,
              color: 'var(--text-secondary)',
            }}
          >
            {t('homeHeroSubtitle')}
          </Typography>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            sx={{ justifyContent: 'center', alignItems: 'center' }}
          >
            {currentUser ? (
              <Button
                component={Link}
                to="/dashboard"
                variant="contained"
                size="large"
                endIcon={<ArrowRight size={17} />}
                sx={{
                  px: 3.5,
                  py: 1.2,
                  borderRadius: 'var(--radius-md)',
                  fontSize: '0.95rem',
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
                  endIcon={<ArrowRight size={17} />}
                  sx={{
                    width: { xs: '100%', sm: 'auto' },
                    px: 3.5,
                    py: 1.2,
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.95rem',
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
                    width: { xs: '100%', sm: 'auto' },
                    px: 3,
                    py: 1.2,
                    borderRadius: 'var(--radius-md)',
                    fontSize: '0.95rem',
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

          {/* Clean 4-Poster Editorial Showcase (Mirrors PosterCard discipline, fits above fold) */}
          <Box
            sx={{
              mt: { xs: 4, md: 5 },
              maxWidth: 960,
              mx: 'auto',
              display: 'grid',
              gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
              gap: { xs: 1.5, sm: 2 },
              textAlign: 'left',
            }}
          >
            {SHOWCASE_POSTERS.map((item) => (
              <Box
                key={item.title}
                className="dual-cue-card"
                sx={{
                  overflow: 'hidden',
                  transition: 'transform var(--duration-base) var(--ease-standard), border-color var(--duration-fast) ease',
                  '&:hover': {
                    transform: 'translateY(-2px)',
                    borderColor: 'var(--border-strong)',
                  },
                }}
              >
                <Box sx={{ position: 'relative', width: '100%', aspectRatio: '2 / 3', overflow: 'hidden', backgroundColor: 'var(--surface-subblock)' }}>
                  <img
                    src={item.poster}
                    alt={item.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                  />

                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      pt: 4,
                      pb: 1,
                      px: 1,
                      background: 'var(--scrim-poster-bottom)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      justifyContent: 'space-between',
                    }}
                  >
                    <Box
                      className="tabular-nums"
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 0.3,
                        px: 0.65,
                        py: 0.18,
                        borderRadius: 'var(--radius-xs)',
                        backgroundColor: 'rgba(14, 16, 22, 0.84)',
                        border: '1px solid rgba(245, 184, 65, 0.45)',
                        color: 'var(--accent-rating)',
                        fontSize: '0.67rem',
                        fontWeight: 700,
                      }}
                    >
                      <Star size={9} fill="currentColor" />
                      {item.rating}
                    </Box>

                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{ fontSize: '0.7rem', fontWeight: 700, color: '#f4f2ee' }}
                    >
                      {item.progress}
                    </Typography>
                  </Box>

                  <Box
                    sx={{
                      position: 'absolute',
                      left: 0,
                      right: 0,
                      bottom: 0,
                      height: 3,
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

                <Box sx={{ px: 1.15, py: 1 }}>
                  <Stack direction="row" spacing={0.5} sx={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                    <Typography variant="body2" noWrap sx={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.84rem', color: 'var(--text-primary)' }}>
                      {item.title}
                    </Typography>
                    <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', fontSize: '0.68rem', flexShrink: 0 }}>
                      {item.year}
                    </Typography>
                  </Stack>
                  <Typography variant="caption" sx={{ display: 'block', mt: 0.25, fontWeight: 600, fontSize: '0.72rem', color: item.statusColor }}>
                    {t(item.statusKey)}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Container>
      </Box>

      {/* Features Section */}
      <Box id="features" sx={{ py: { xs: 6, md: 7.5 }, borderTop: '1px solid var(--border-subtle)' }}>
        <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
          <Box sx={{ textAlign: 'center', mb: 4.5 }}>
            <Typography
              variant="h4"
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: { xs: '1.55rem', md: '2rem' },
                color: 'var(--text-primary)',
              }}
            >
              {t('homeFeaturesHeading')}
            </Typography>
            <Typography
              variant="body1"
              sx={{
                color: 'var(--text-secondary)',
                mt: 1,
                maxWidth: 560,
                mx: 'auto',
                textWrap: 'balance',
              }}
            >
              {t('homeFeaturesSub')}
            </Typography>
          </Box>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
              gap: 2.25,
            }}
          >
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <Box key={feat.title} className="dual-cue-card" sx={{ p: 2.75 }}>
                  <Box
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 'var(--radius-md)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: feat.bg,
                      color: feat.fg,
                      mb: 1.75,
                    }}
                  >
                    <Icon size={20} />
                  </Box>
                  <Typography
                    variant="h6"
                    sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)', mb: 0.85 }}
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
      <Box sx={{ mt: 'auto', pt: 4.5, pb: 4.5, borderTop: '1px solid var(--border-structural)', backgroundColor: 'var(--surface-card)' }}>
        <Container maxWidth="lg" sx={{ textAlign: 'center', px: { xs: 2, sm: 3 } }}>
          <Typography
            variant="h4"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: { xs: '1.45rem', md: '1.85rem' },
              color: 'var(--text-primary)',
              mb: 2.25,
            }}
          >
            {t('homeFinalTitle')}
          </Typography>
          <Button
            component={Link}
            to={currentUser ? '/dashboard' : '/register'}
            variant="contained"
            size="large"
            endIcon={<ArrowRight size={17} />}
            sx={{
              px: 3.5,
              py: 1.2,
              borderRadius: 'var(--radius-md)',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
            }}
          >
            {currentUser ? t('homeCtaDashboard') : t('homeFinalCta')}
          </Button>
          <Typography variant="caption" sx={{ display: 'block', mt: 3.5, color: 'var(--text-muted)', textWrap: 'balance' }}>
            © {new Date().getFullYear()} {t('homeFooter')}
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
