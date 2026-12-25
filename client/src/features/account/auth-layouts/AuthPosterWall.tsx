import { Box } from '@mui/material';
import { useReducedMotion } from 'motion/react';
import type { AuthLayoutProps } from './AuthSplitCinema';

/**
 * Auth Layout 3 — Parede Viva de Pôsteres (Plex / Spotify)
 * Multi-column slow-scrolling poster marquee (GPU translate3d, pauses on hover, reduced-motion safe)
 * behind a high-contrast radial vignette + crisp centered auth card.
 */
export default function AuthPosterWall({ children, posters }: AuthLayoutProps) {
  const prefersReducedMotion = useReducedMotion();

  const cols = [0, 1, 2, 3, 4].map((colIdx) => {
    const colItems = posters.filter((_, idx) => idx % 5 === colIdx);
    const base = colItems.length >= 2 ? colItems : posters.slice(0, 4);
    return [...base, ...base]; // duplicate for seamless 50% marquee loop
  });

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
        '&:hover .poster-wall-track': {
          animationPlayState: 'paused',
        },
      }}
    >
      {/* Animated Vertical Poster Columns */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: '-6% -4%',
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(3, minmax(0, 1fr))',
            md: 'repeat(5, minmax(0, 1fr))',
          },
          gap: { xs: 1.5, md: 2.25 },
          opacity: 0.42,
          transform: 'rotate(-4deg) scale(1.06)',
          pointerEvents: 'none',
        }}
      >
        {cols.map((col, colIdx) => {
          const reverse = colIdx % 2 === 1;
          const durationSec = 42 + colIdx * 6;
          return (
            <Box
              key={colIdx}
              sx={{
                display: colIdx >= 3 ? { xs: 'none', md: 'block' } : 'block',
                overflow: 'hidden',
              }}
            >
              <Box
                className="poster-wall-track"
                sx={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: { xs: 1.5, md: 2.25 },
                  willChange: 'transform',
                  animation: prefersReducedMotion
                    ? 'none'
                    : `${reverse ? 'posterMarqueeDown' : 'posterMarqueeUp'} ${durationSec}s linear infinite`,
                }}
              >
                {col.map((item, idx) => (
                  <Box
                    key={`${item.id}-${idx}`}
                    sx={{
                      width: '100%',
                      aspectRatio: '2 / 3',
                      borderRadius: 'var(--radius-md)',
                      overflow: 'hidden',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      backgroundColor: '#161922',
                      flexShrink: 0,
                    }}
                  >
                    <Box
                      component="img"
                      src={item.poster}
                      alt=""
                      loading="lazy"
                      sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  </Box>
                ))}
              </Box>
            </Box>
          );
        })}
      </Box>

      {/* Deep Protective Vignette for WCAG AAA Readability */}
      <Box
        aria-hidden="true"
        sx={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse 64% 66% at 50% 50%, rgba(10,12,17,0.68) 0%, rgba(10,12,17,0.92) 100%)',
          zIndex: 1,
        }}
      />

      {/* Centered Crisp Dual-Cue Auth Card */}
      <Box
        sx={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: 468,
          p: { xs: 0.65, sm: 0.85 },
          borderRadius: 'calc(var(--radius-xl) + 4px)',
          backgroundColor: 'rgba(255, 255, 255, 0.07)',
          backdropFilter: 'blur(14px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          boxShadow: '0 28px 64px rgba(0, 0, 0, 0.65)',
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
