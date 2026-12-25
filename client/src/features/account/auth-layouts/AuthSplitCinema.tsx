import { useEffect, useState, type ReactNode } from 'react';
import { Box, Chip, IconButton, Stack, Typography } from '@mui/material';
import { ChevronLeft, ChevronRight, Flame, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import BrandLogo from '../../../app/shared/components/BrandLogo';
import { useI18n } from '../../../app/i18n/i18nContext';
import type { ShowcaseTitle } from '../../home/data/landingShowcaseData';

export interface AuthLayoutProps {
  children: ReactNode;
  backdrops: ShowcaseTitle[];
  posters: ShowcaseTitle[];
  mode: 'login' | 'register';
}

/**
 * Auth Layout 1 — Split-Screen Cinematográfico Vivo (Apple TV+ / Letterboxd)
 * Left 55%: rotating full-bleed TMDB backdrops with Ken Burns zoom + clickable scene switcher.
 * Right 45%: crisp Dual-Cue form surface.
 */
export default function AuthSplitCinema({ children, backdrops }: AuthLayoutProps) {
  const { t } = useI18n();
  const prefersReducedMotion = useReducedMotion();
  const [sceneIdx, setSceneIdx] = useState(0);

  const safeBackdrops = backdrops.length > 0 ? backdrops : [];
  const active = safeBackdrops[sceneIdx % Math.max(1, safeBackdrops.length)];

  useEffect(() => {
    if (prefersReducedMotion || safeBackdrops.length <= 1) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % safeBackdrops.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, safeBackdrops.length]);

  const stepScene = (delta: number) => {
    if (safeBackdrops.length <= 1) return;
    setSceneIdx((prev) => (prev + delta + safeBackdrops.length) % safeBackdrops.length);
  };

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - var(--navbar-height))',
        width: '100%',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.15fr) minmax(0, 0.85fr)' },
      }}
    >
      {/* Left Live Cinema Backdrop Stage (Collapses into sleek mobile banner on xs/sm) */}
      <Box
        sx={{
          position: 'relative',
          minHeight: { xs: 190, sm: 230, md: 'calc(100vh - var(--navbar-height))' },
          overflow: 'hidden',
          backgroundColor: '#0c0e13',
          borderRight: { md: '1px solid var(--border-structural)' },
          borderBottom: { xs: '1px solid var(--border-structural)', md: 'none' },
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { xs: 2.5, sm: 3.5, md: 5 },
        }}
      >
        {/* Crossfading Widescreen Backdrop */}
        <AnimatePresence mode="sync">
          {active && (
            <motion.div
              key={active.id}
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.75, ease: 'easeInOut' }}
              style={{ position: 'absolute', inset: 0 }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  width: '100%',
                  height: '100%',
                  backgroundImage: `url(${active.backdrop})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center 25%',
                  animation: prefersReducedMotion ? 'none' : 'authKenBurns 12s ease-out forwards',
                  willChange: 'transform',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Protective Cinema Scrim */}
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(10,12,17,0.62) 0%, rgba(10,12,17,0.34) 45%, rgba(10,12,17,0.94) 100%)',
            zIndex: 1,
          }}
        />

        {/* Top Brand + Featured Label */}
        <Stack direction="row" sx={{ position: 'relative', zIndex: 2, alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: { xs: 'none', md: 'inline-flex' } }}>
            <BrandLogo size="md" />
          </Box>
          {active && (
            <Chip
              size="small"
              icon={active.isTrending ? <Flame size={12} /> : undefined}
              label={active.isTrending ? t('homeTrendingBadge') : t('authBackdropLabel')}
              sx={{
                fontWeight: 700,
                fontSize: '0.68rem',
                backgroundColor: 'rgba(14, 16, 22, 0.76)',
                backdropFilter: 'blur(10px)',
                color: active.isTrending ? '#ff8b7a' : '#2ec4b6',
                border: `1px solid ${active.isTrending ? 'rgba(232, 93, 74, 0.45)' : 'rgba(46, 196, 182, 0.4)'}`,
                '& .MuiChip-icon': { color: '#ff8b7a' },
              }}
            />
          )}
        </Stack>

        {/* Bottom Editorial Tagline + Interactive Scene Switcher */}
        <Box sx={{ position: 'relative', zIndex: 2, mt: 'auto' }}>
          <Typography
            variant="h3"
            sx={{
              display: { xs: 'none', md: 'block' },
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: { md: '2rem', lg: '2.45rem' },
              lineHeight: 1.1,
              letterSpacing: '-0.03em',
              color: '#f4f2ee',
              maxWidth: 520,
              mb: 1.5,
              textWrap: 'balance',
            }}
          >
            {t('homeHeroTitle1')}{' '}
            <Box component="span" sx={{ color: '#ff8b7a' }}>
              {t('homeHeroTitle2')}
            </Box>
          </Typography>

          <Typography
            variant="body2"
            sx={{
              display: { xs: 'none', md: 'block' },
              color: 'rgba(244, 242, 238, 0.78)',
              maxWidth: 460,
              lineHeight: 1.6,
              mb: 3,
            }}
          >
            {t('homeHeroSubtitle')}
          </Typography>

          {/* Active Title Metadata + Interactive Scene Controls */}
          {active && (
            <Stack
              direction="row"
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 1.5,
                p: 1.25,
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'rgba(14, 16, 22, 0.72)',
                backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255, 255, 255, 0.14)',
              }}
            >
              <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                <Box
                  component="img"
                  src={active.poster}
                  alt={active.title}
                  sx={{ width: 32, height: 48, borderRadius: '5px', objectFit: 'cover', flexShrink: 0 }}
                />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="subtitle2" noWrap sx={{ fontWeight: 700, color: '#f4f2ee', fontSize: '0.86rem' }}>
                    {active.title}
                  </Typography>
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Typography variant="caption" className="tabular-nums" sx={{ color: 'rgba(244,242,238,0.72)', fontSize: '0.72rem' }}>
                      {active.year} · {active.mediaType === 'movie' ? t('badgeMovie') : t('badgeSeries')}
                    </Typography>
                    <Box className="tabular-nums" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.3, color: '#f5b841', fontSize: '0.72rem', fontWeight: 700 }}>
                      <Star size={11} fill="currentColor" />
                      {active.rating}
                    </Box>
                  </Stack>
                </Box>
              </Stack>

              <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center', flexShrink: 0 }}>
                <IconButton
                  size="small"
                  onClick={() => stepScene(-1)}
                  aria-label="Previous scene"
                  sx={{ color: 'rgba(244,242,238,0.8)', '&:hover': { color: '#ffffff', backgroundColor: 'rgba(255,255,255,0.1)' } }}
                >
                  <ChevronLeft size={16} />
                </IconButton>
                <Stack direction="row" spacing={0.5} sx={{ display: { xs: 'none', sm: 'flex' }, px: 0.5 }}>
                  {safeBackdrops.map((b, idx) => (
                    <Box
                      key={b.id}
                      component="button"
                      type="button"
                      aria-label={b.title}
                      onClick={() => setSceneIdx(idx)}
                      sx={{
                        width: idx === sceneIdx % safeBackdrops.length ? 18 : 6,
                        height: 6,
                        p: 0,
                        border: 'none',
                        borderRadius: '999px',
                        cursor: 'pointer',
                        backgroundColor: idx === sceneIdx % safeBackdrops.length ? '#ff8b7a' : 'rgba(255,255,255,0.32)',
                        transition: 'width 200ms ease, background-color 200ms ease',
                      }}
                    />
                  ))}
                </Stack>
                <IconButton
                  size="small"
                  onClick={() => stepScene(1)}
                  aria-label="Next scene"
                  sx={{ color: 'rgba(244,242,238,0.8)', '&:hover': { color: '#ffffff', backgroundColor: 'rgba(255,255,255,0.1)' } }}
                >
                  <ChevronRight size={16} />
                </IconButton>
              </Stack>
            </Stack>
          )}
        </Box>
      </Box>

      {/* Right Clean Auth Form Surface */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2, sm: 4 },
          py: { xs: 4, md: 6 },
          backgroundColor: 'var(--surface-canvas)',
        }}
      >
        <Box sx={{ width: '100%', maxWidth: 460 }}>{children}</Box>
      </Box>
    </Box>
  );
}
