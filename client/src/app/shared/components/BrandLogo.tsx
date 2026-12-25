import { Box, Typography } from '@mui/material';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
}

const SIZE_MAP = {
  sm: { mark: 28, font: '0.96rem', gap: 0.9 },
  md: { mark: 30, font: { xs: '0.96rem', sm: '1.05rem' }, gap: 1 },
  lg: { mark: 38, font: '1.25rem', gap: 1.2 },
} as const;

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        width: size,
        height: size,
        borderRadius: size >= 36 ? '10px' : '8px',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        background: 'linear-gradient(145deg, var(--brand-primary-hover) 0%, var(--brand-primary) 100%)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 2px 8px var(--brand-primary-soft)',
      }}
    >
      <svg
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Play / projection frame */}
        <path
          d="M8.4 4.75C8.4 3.92 9.3 3.41 10.02 3.83L17.35 8.11C18.06 8.53 18.06 9.55 17.35 9.97L10.02 14.25C9.3 14.67 8.4 14.16 8.4 13.33V4.75Z"
          fill="#FDFCFA"
        />
        {/* Episode progress track */}
        <rect x="4.2" y="17.8" width="10.2" height="2.4" rx="1.2" fill="#FDFCFA" />
        <rect x="15.8" y="17.8" width="4" height="2.4" rx="1.2" fill="var(--accent-rating)" />
      </svg>
    </Box>
  );
}

export default function BrandLogo({ size = 'md', showWordmark = true }: BrandLogoProps) {
  const cfg = SIZE_MAP[size];

  return (
    <Box
      component="span"
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: cfg.gap,
        userSelect: 'none',
        lineHeight: 1,
      }}
    >
      <BrandMark size={cfg.mark} />
      {showWordmark && (
        <Typography
          component="span"
          sx={{
            fontFamily: 'var(--font-display)',
            fontSize: cfg.font,
            letterSpacing: '-0.03em',
            lineHeight: 1,
            display: 'inline-flex',
            alignItems: 'baseline',
          }}
        >
          <Box component="span" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
            Series
          </Box>
          <Box component="span" sx={{ fontWeight: 500, color: 'var(--text-secondary)' }}>
            Tracker
          </Box>
        </Typography>
      )}
    </Box>
  );
}
