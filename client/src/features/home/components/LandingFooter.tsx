import { Box, Button, Chip, Container, Stack, Typography } from '@mui/material';
import {
  ArrowRight,
  BarChart3,
  Cloud,
  Globe,
  Moon,
  Palette,
  Sun,
} from 'lucide-react';
import { Link } from 'react-router';
import { useI18n } from '../../../app/i18n/i18nContext';
import { useAppTheme } from '../../../app/theme/themeContext';
import { useAccount } from '../../../lib/hooks/useAccount';
import BrandLogo from '../../../app/shared/components/BrandLogo';

/**
 * Shared Asymmetric Bento Grid — lets visitors test Dual-Cue palettes & i18n live right in the page.
 */
export function LandingBentoSection() {
  const { t, lang, setLang } = useI18n();
  const { mode, palette, setMode, setPalette } = useAppTheme();

  return (
    <Box
      id="bento"
      component="section"
      sx={{
        py: { xs: 7, md: 9 },
        borderTop: '1px solid var(--border-subtle)',
        backgroundColor: 'var(--surface-canvas)',
      }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Box sx={{ textAlign: 'center', mb: { xs: 4, md: 5.5 }, maxWidth: 640, mx: 'auto' }}>
          <Typography
            variant="h3"
            sx={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: { xs: '1.65rem', md: '2.15rem' },
              letterSpacing: '-0.025em',
              color: 'var(--text-primary)',
            }}
          >
            {t('homeBentoHeading')}
          </Typography>
          <Typography
            variant="body1"
            sx={{ mt: 1.25, color: 'var(--text-secondary)', lineHeight: 1.6 }}
          >
            {t('homeBentoSub')}
          </Typography>
        </Box>

        {/* Asymmetric 12-col Bento Grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: 'repeat(12, minmax(0, 1fr))' },
            gap: 2.25,
          }}
        >
          {/* Card 1: Dual-Cue Palettes (Interactive Live Switcher) — 7 cols */}
          <Box
            className="dual-cue-card"
            sx={{
              gridColumn: { xs: 'span 1', md: 'span 7' },
              p: { xs: 2.5, sm: 3 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2.5,
            }}
          >
            <Box>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--brand-primary-soft)',
                  color: 'var(--brand-primary-text)',
                  mb: 1.5,
                }}
              >
                <Palette size={19} />
              </Box>
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mb: 0.75 }}>
                {t('homeBentoThemeTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t('homeBentoThemeDesc')}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
              <Chip
                clickable
                onClick={() => setPalette('atelier')}
                label="Cinema Atelier"
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: palette === 'atelier' ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                  color: palette === 'atelier' ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                  border: `1px solid ${palette === 'atelier' ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                }}
              />
              <Chip
                clickable
                onClick={() => setPalette('aurora')}
                label="Aurora Studio"
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: palette === 'aurora' ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                  color: palette === 'aurora' ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                  border: `1px solid ${palette === 'aurora' ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                }}
              />
              <Chip
                clickable
                onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')}
                icon={mode === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
                label={mode === 'dark' ? t('themeLight') : t('themeDark')}
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--text-primary)',
                  border: '1px solid var(--border-structural)',
                  '& .MuiChip-icon': { color: 'var(--accent-rating)' },
                }}
              />
            </Stack>
          </Box>

          {/* Card 2: Instant Bilingual (PT-BR / EN) — 5 cols */}
          <Box
            className="dual-cue-card"
            sx={{
              gridColumn: { xs: 'span 1', md: 'span 5' },
              p: { xs: 2.5, sm: 3 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2.5,
            }}
          >
            <Box>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--brand-secondary-soft)',
                  color: 'var(--brand-secondary)',
                  mb: 1.5,
                }}
              >
                <Globe size={19} />
              </Box>
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mb: 0.75 }}>
                {t('homeBentoI18nTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t('homeBentoI18nDesc')}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1}>
              <Chip
                clickable
                onClick={() => setLang('pt-BR')}
                label="Português (BR)"
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: lang === 'pt-BR' ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: lang === 'pt-BR' ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  border: `1px solid ${lang === 'pt-BR' ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                }}
              />
              <Chip
                clickable
                onClick={() => setLang('en')}
                label="English (US)"
                size="small"
                sx={{
                  fontWeight: 600,
                  backgroundColor: lang === 'en' ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: lang === 'en' ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  border: `1px solid ${lang === 'en' ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                }}
              />
            </Stack>
          </Box>

          {/* Card 3: Apache ECharts Analytics — 5 cols */}
          <Box
            className="dual-cue-card"
            sx={{
              gridColumn: { xs: 'span 1', md: 'span 5' },
              p: { xs: 2.5, sm: 3 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--accent-rating-soft)',
                  color: 'var(--accent-rating)',
                  mb: 1.5,
                }}
              >
                <BarChart3 size={19} />
              </Box>
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mb: 0.75 }}>
                {t('homeBentoStatsTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t('homeBentoStatsDesc')}
              </Typography>
            </Box>

            {/* Clean tabular spark-bars preview */}
            <Box
              sx={{
                p: 1.5,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--surface-subblock)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                alignItems: 'flex-end',
                gap: 0.75,
                height: 58,
              }}
            >
              {[28, 46, 36, 72, 54, 92, 64, 84, 48, 76].map((h, i) => (
                <Box
                  key={i}
                  sx={{
                    flex: 1,
                    height: `${h}%`,
                    borderRadius: '3px 3px 0 0',
                    backgroundColor: i % 3 === 0 ? 'var(--brand-primary)' : 'var(--brand-secondary)',
                    opacity: 0.85,
                  }}
                />
              ))}
            </Box>
          </Box>

          {/* Card 4: Production Cloud Architecture — 7 cols */}
          <Box
            className="dual-cue-card"
            sx={{
              gridColumn: { xs: 'span 1', md: 'span 7' },
              p: { xs: 2.5, sm: 3 },
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 2,
            }}
          >
            <Box>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-md)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--status-completed-bg)',
                  color: 'var(--status-completed-fg)',
                  mb: 1.5,
                }}
              >
                <Cloud size={19} />
              </Box>
              <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, mb: 0.75 }}>
                {t('homeBentoCloudTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {t('homeBentoCloudDesc')}
              </Typography>
            </Box>

            <Stack direction="row" spacing={0.85} sx={{ flexWrap: 'wrap', gap: 0.85 }}>
              {['.NET 10 LTS', 'React 19', 'MCP + OAuth 2.1', 'AWS CloudFront + S3', 'EC2 ARM64 Docker', 'Neon PostgreSQL'].map((tag) => (
                <Box
                  key={tag}
                  className="tabular-nums"
                  sx={{
                    px: 1.15,
                    py: 0.45,
                    borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--surface-subblock)',
                    border: '1px solid var(--border-structural)',
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}
                >
                  {tag}
                </Box>
              ))}
            </Stack>
          </Box>
        </Box>
      </Container>
    </Box>
  );
}

/**
 * Shared Final CTA & Compliant TMDB Attribution Footer.
 */
export default function LandingFooter() {
  const { t } = useI18n();
  const { currentUser } = useAccount();

  return (
    <Box
      component="footer"
      sx={{
        mt: 'auto',
        pt: { xs: 6, md: 7.5 },
        pb: { xs: 5, md: 6 },
        borderTop: '1px solid var(--border-structural)',
        backgroundColor: 'var(--surface-card)',
      }}
    >
      <Container maxWidth="md" sx={{ textAlign: 'center', px: { xs: 2, sm: 3 } }}>
        <Typography
          variant="h3"
          sx={{
            fontFamily: 'var(--font-display)',
            fontWeight: 700,
            fontSize: { xs: '1.5rem', md: '2rem' },
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
            textWrap: 'balance',
          }}
        >
          {t('homeFinalTitle')}
        </Typography>

        <Typography
          variant="body1"
          sx={{
            mt: 1.25,
            mb: 3,
            color: 'var(--text-secondary)',
            maxWidth: 540,
            mx: 'auto',
            lineHeight: 1.6,
          }}
        >
          {t('homeFinalSub')}
        </Typography>

        <Button
          component={Link}
          to={currentUser ? '/dashboard' : '/register'}
          variant="contained"
          size="large"
          endIcon={<ArrowRight size={17} />}
          sx={{
            px: 3.75,
            py: 1.3,
            borderRadius: 'var(--radius-md)',
            fontSize: '0.96rem',
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
          }}
        >
          {currentUser ? t('homeCtaDashboard') : t('homeFinalCta')}
        </Button>

        {/* Mandatory TMDB Attribution Block (Subordinate Logo + Required Text Notice) */}
        <Box
          sx={{
            mt: 5.5,
            pt: 3,
            borderTop: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
            <BrandLogo size="sm" />
            <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)' }}>
              © {new Date().getFullYear()}
            </Typography>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            sx={{ alignItems: 'center', justifyContent: 'center' }}
          >
            {/* Official-style compact TMDB attribution mark (subordinate to SeriesTracker logo) */}
            <Box
              component="a"
              href="https://www.themoviedb.org/"
              target="_blank"
              rel="noreferrer"
              aria-label="The Movie Database (TMDB)"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.65,
                px: 1,
                py: 0.35,
                borderRadius: 'var(--radius-xs)',
                backgroundColor: '#0d253f',
                border: '1px solid rgba(1, 180, 228, 0.35)',
                textDecoration: 'none',
                flexShrink: 0,
              }}
            >
              <svg width="16" height="10" viewBox="0 0 28 16" fill="none" aria-hidden="true">
                <defs>
                  <linearGradient id="tmdbGrad" x1="0" y1="0" x2="28" y2="16" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#90cea1" />
                    <stop offset="100%" stopColor="#01b4e4" />
                  </linearGradient>
                </defs>
                <rect x="0" y="3" width="18" height="10" rx="5" fill="url(#tmdbGrad)" />
                <circle cx="23" cy="8" r="4.5" fill="#01b4e4" />
              </svg>
              <Typography
                component="span"
                sx={{
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  color: '#90cea1',
                  lineHeight: 1,
                }}
              >
                TMDB
              </Typography>
            </Box>

            <Typography
              variant="caption"
              sx={{
                color: 'var(--text-muted)',
                fontSize: '0.73rem',
                textAlign: { xs: 'center', sm: 'right' },
                maxWidth: 420,
              }}
            >
              {t('homeTmdbNotice')}
            </Typography>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
