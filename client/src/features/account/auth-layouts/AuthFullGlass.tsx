import { useEffect, useState } from 'react';
import { Box, ButtonBase, Stack, Typography } from '@mui/material';
import { Flame, RefreshCw, Star } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useI18n } from '../../../app/i18n/i18nContext';
import type { AuthLayoutProps } from './AuthSplitCinema';

/**
 * Auth Layout 2 — Full-Bleed Theater Backdrop + Frosted Glass Card (Max / Netflix Premium)
 * 100% cinema backdrop with deep radial vignette, centered glassmorphic card, and clickable scene pill.
 */
export default function AuthFullGlass({ children, backdrops }: AuthLayoutProps) {
  const { t } = useI18n();
  const prefersReducedMotion = useReducedMotion();
  const [sceneIdx, setSceneIdx] = useState(0);

  const safeBackdrops = backdrops.length > 0 ? backdrops : [];
  const active = safeBackdrops[sceneIdx % Math.max(1, safeBackdrops.length)];

  useEffect(() => {
    if (prefersReducedMotion || safeBackdrops.length <= 1) return;
    const timer = window.setInterval(() => {
      setSceneIdx((prev) => (prev + 1) % safeBackdrops.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [prefersReducedMotion, safeBackdrops.length]);

  const nextScene = () => {
    if (safeBackdrops.length <= 1) return;
    setSceneIdx((prev) => (prev + 1) % safeBackdrops.length);
  };

  return (
    <Box
      sx={{
        position: 'relative',
        minHeight: 'calc(100vh - var(--navbar-height))',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        px: { xs: 2, sm: 3 },
        py: { xs: 4, md: 6 },
        backgroundColor: '#0c0e13',
      }}
    >
      {/* Full-Bleed Rotating Cinema Backdrop */}
      <AnimatePresence mode="sync">
        {active && (
          <motion.div
            key={active.id}
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.85, ease: 'easeInOut' }}
            style={{ position: 'absolute', inset: 0 }}
          >
            <Box
              aria-hidden="true"
              sx={{
                width: '100%',
                height: '100%',
                backgroundImage: `url(${active.backdrop})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center 24%',
                filter: 'blur(2px) saturate(1.12)',
                animation: prefersReducedMotion ? 'none' : 'authKenBurns 14s ease-out forwards',
                willChange: 'transform',
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Deep Cinematic Radial Vignette */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 68% 68% at 50% 45%, rgba(10,12,17,0.48) 0%, rgba(10,12,17,0.88) 100%)',
          zIndex: 1,
        }}
      />

      {/* Centered Frosted Glass Auth Container */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: 472,
          p: { xs: 0.65, sm: 0.9 },
          borderRadius: 'calc(var(--radius-xl) + 4px)',
          backgroundColor: 'rgba(255, 255, 255, 0.08)',
          backdropFilter: 'blur(18px)',
          border: '1px solid rgba(255, 255, 255, 0.18)',
          boxShadow: '0 28px 68px rgba(0, 0, 0, 0.62)',
        }}
      >
        {children}
      </Box>

      {/* Discreet Interactive Scene Credit Pill (Bottom-Left) */}
      {active && (
        <ButtonBase
          onClick={nextScene}
          aria-label={active.title}
          sx={{
            position: 'absolute',
            left: { xs: 16, sm: 24 },
            bottom: { xs: 14, sm: 20 },
            zIndex: 2,
            display: { xs: 'none', sm: 'inline-flex' },
            alignItems: 'center',
            gap: 1,
            px: 1.35,
            py: 0.75,
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'rgba(14, 16, 22, 0.76)',
            backdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.16)',
            color: '#f4f2ee',
            transition: 'border-color 160ms ease, background-color 160ms ease',
            '&:hover': {
              borderColor: 'rgba(255, 255, 255, 0.36)',
              backgroundColor: 'rgba(14, 16, 22, 0.9)',
            },
          }}
        >
          {active.isTrending && (
            <Stack direction="row" spacing={0.35} sx={{ alignItems: 'center', color: '#ff8b7a' }}>
              <Flame size={12} />
              <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.66rem', color: '#ff8b7a' }}>
                {t('homeTrendingBadge')}
              </Typography>
            </Stack>
          )}
          <Typography variant="caption" sx={{ fontWeight: 700, color: '#f4f2ee', fontSize: '0.74rem' }}>
            {active.title}
          </Typography>
          <Stack direction="row" spacing={0.35} className="tabular-nums" sx={{ alignItems: 'center', color: '#f5b841', fontSize: '0.7rem', fontWeight: 700 }}>
            <Star size={10} fill="currentColor" />
            <span>{active.rating}</span>
          </Stack>
          <Typography variant="caption" className="tabular-nums" sx={{ color: 'rgba(244,242,238,0.6)', fontSize: '0.68rem' }}>
            · {active.year}
          </Typography>
          <RefreshCw size={11} color="rgba(244,242,238,0.65)" />
        </ButtonBase>
      )}
    </Box>
  );
}
