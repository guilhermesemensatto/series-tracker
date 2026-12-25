import { Box, Stack, Typography } from '@mui/material';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Link } from 'react-router';
import { useI18n } from '../../../app/i18n/i18nContext';

/**
 * Renders inline **highlighted** spans inside translated headlines using the chosen theme accent color.
 */
export function AccentText({ text, color }: { text: string; color: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <Box key={idx} component="span" sx={{ color }}>
              {part.slice(2, -2)}
            </Box>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

/**
 * Subtle 2026 "Works with AI / MCP-Native" proof strip placed right under the Hero CTAs.
 */
export function HeroAiStrip({
  darkOverlay = false,
  align = 'center',
}: {
  darkOverlay?: boolean;
  align?: 'center' | 'left';
}) {
  const { t } = useI18n();

  return (
    <Box
      sx={{
        mt: 2.25,
        display: 'flex',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
      }}
    >
      <Box
        component={Link}
        to="/ai"
        sx={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 1,
          flexWrap: 'wrap',
          justifyContent: align === 'center' ? 'center' : 'flex-start',
          px: 1.5,
          py: 0.65,
          borderRadius: 'var(--radius-pill)',
          textDecoration: 'none',
          backgroundColor: darkOverlay ? 'rgba(14, 17, 24, 0.72)' : 'var(--surface-card)',
          border: darkOverlay
            ? '1px solid rgba(46, 196, 182, 0.42)'
            : '1px solid var(--border-structural)',
          backdropFilter: darkOverlay ? 'blur(10px)' : undefined,
          transition: 'border-color 150ms ease, transform 150ms ease, background-color 150ms ease',
          '&:hover': {
            borderColor: darkOverlay ? '#2ec4b6' : 'var(--brand-secondary-border)',
            transform: 'translateY(-1px)',
            backgroundColor: darkOverlay ? 'rgba(14, 17, 24, 0.9)' : 'var(--surface-subblock)',
          },
        }}
      >
        <Stack direction="row" spacing={0.55} sx={{ alignItems: 'center' }}>
          <Sparkles size={13} color={darkOverlay ? '#2ec4b6' : 'var(--brand-secondary)'} />
          <Typography
            component="span"
            variant="caption"
            sx={{
              fontWeight: 800,
              fontSize: '0.7rem',
              letterSpacing: '0.04em',
              color: darkOverlay ? '#2ec4b6' : 'var(--brand-secondary)',
            }}
          >
            {t('homeAiStripTag')}
          </Typography>
        </Stack>

        <Box
          component="span"
          sx={{
            width: 3,
            height: 3,
            borderRadius: '50%',
            backgroundColor: darkOverlay ? 'rgba(244,242,238,0.4)' : 'var(--border-strong)',
            display: { xs: 'none', sm: 'inline-block' },
          }}
        />

        <Typography
          component="span"
          variant="caption"
          sx={{
            fontSize: '0.74rem',
            fontWeight: 600,
            color: darkOverlay ? 'rgba(244, 242, 238, 0.88)' : 'var(--text-secondary)',
          }}
        >
          {t('homeAiStripText')}
        </Typography>

        <ArrowRight size={13} color={darkOverlay ? '#ff8b7a' : 'var(--brand-primary-text)'} />
      </Box>
    </Box>
  );
}
