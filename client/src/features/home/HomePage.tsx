import { lazy, Suspense, useEffect, useState } from 'react';
import { Box, Button, Container, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import { Shuffle, SlidersHorizontal, X } from 'lucide-react';
import { useI18n } from '../../app/i18n/i18nContext';
import type { LandingVariant } from './data/landingShowcaseData';

const LandingOptionA = lazy(() => import('./variants/LandingOptionA'));
const LandingOptionB = lazy(() => import('./variants/LandingOptionB'));
const LandingOptionC = lazy(() => import('./variants/LandingOptionC'));

const STORAGE_MODE_KEY = 'st_landing_mode';
const STORAGE_VARIANT_KEY = 'st_landing_variant';
const ALL_VARIANTS: LandingVariant[] = ['a', 'b', 'c'];

function pickRandomVariant(exclude?: LandingVariant | null): LandingVariant {
  const pool = exclude ? ALL_VARIANTS.filter((v) => v !== exclude) : ALL_VARIANTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

function resolveInitialLandingState(): { variant: LandingVariant; randomMode: boolean } {
  const params = new URLSearchParams(window.location.search);
  const queryParam = params.get('variant')?.toLowerCase();

  if (queryParam === 'a' || queryParam === 'b' || queryParam === 'c') {
    return { variant: queryParam, randomMode: false };
  }

  const savedVariant = localStorage.getItem(STORAGE_VARIANT_KEY);
  const validSaved: LandingVariant | null =
    savedVariant === 'a' || savedVariant === 'b' || savedVariant === 'c' ? savedVariant : null;

  if (queryParam === 'random' || localStorage.getItem(STORAGE_MODE_KEY) === 'random') {
    const picked = pickRandomVariant(validSaved);
    localStorage.setItem(STORAGE_VARIANT_KEY, picked);
    return { variant: picked, randomMode: true };
  }

  return { variant: validSaved ?? 'a', randomMode: false };
}

export default function HomePage() {
  const { t } = useI18n();
  const [initial] = useState(resolveInitialLandingState);
  const [variant, setVariant] = useState<LandingVariant>(initial.variant);
  const [randomMode, setRandomMode] = useState<boolean>(initial.randomMode);
  const [barVisible, setBarVisible] = useState(true);

  useEffect(() => {
    localStorage.setItem(STORAGE_VARIANT_KEY, variant);
    localStorage.setItem(STORAGE_MODE_KEY, randomMode ? 'random' : 'fixed');
  }, [variant, randomMode]);

  const selectFixedVariant = (next: LandingVariant) => {
    setRandomMode(false);
    setVariant(next);
    const url = new URL(window.location.href);
    url.searchParams.set('variant', next);
    window.history.replaceState({}, '', url.toString());
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const toggleRandomRotation = () => {
    if (randomMode) {
      setRandomMode(false);
      const url = new URL(window.location.href);
      url.searchParams.set('variant', variant);
      window.history.replaceState({}, '', url.toString());
    } else {
      const picked = pickRandomVariant(variant);
      setRandomMode(true);
      setVariant(picked);
      const url = new URL(window.location.href);
      url.searchParams.set('variant', 'random');
      window.history.replaceState({}, '', url.toString());
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const variantButtons: { id: LandingVariant; fullLabel: string; shortLabel: string }[] = [
    { id: 'a', fullLabel: t('homeVariantA'), shortLabel: 'A' },
    { id: 'b', fullLabel: t('homeVariantB'), shortLabel: 'B' },
    { id: 'c', fullLabel: t('homeVariantC'), shortLabel: 'C' },
  ];

  return (
    <Box sx={{ width: '100%', minHeight: '100vh', backgroundColor: 'var(--surface-canvas)' }}>
      {/* Non-Overlapping Top A/B/n Evaluation Bar — Zero overlap with hero/widgets/mobile */}
      {barVisible ? (
        <Box
          role="region"
          aria-label="Landing Page Variant Switcher"
          sx={{
            width: '100%',
            backgroundColor: 'var(--surface-card)',
            borderBottom: '1px solid var(--border-structural)',
            py: 0.7,
          }}
        >
          <Container maxWidth="xl" sx={{ px: { xs: 1.5, sm: 3 } }}>
            <Stack
              direction="row"
              spacing={{ xs: 0.5, sm: 0.75 }}
              sx={{ alignItems: 'center', justifyContent: 'center', flexWrap: 'nowrap' }}
            >
              <Typography
                variant="caption"
                sx={{
                  display: { xs: 'none', md: 'inline' },
                  mr: 0.5,
                  fontWeight: 800,
                  fontSize: '0.67rem',
                  letterSpacing: '0.09em',
                  textTransform: 'uppercase',
                  color: 'var(--text-muted)',
                  flexShrink: 0,
                }}
              >
                {t('homeVariantLabel')}:
              </Typography>

              {variantButtons.map((btn) => {
                const active = variant === btn.id;
                return (
                  <Button
                    key={btn.id}
                    size="small"
                    onClick={() => selectFixedVariant(btn.id)}
                    sx={{
                      minWidth: { xs: 36, sm: 'auto' },
                      px: { xs: 1, sm: 1.45 },
                      py: 0.35,
                      borderRadius: 'var(--radius-pill)',
                      fontSize: { xs: '0.72rem', sm: '0.75rem' },
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      flexShrink: 0,
                      backgroundColor: active ? 'var(--brand-primary)' : 'var(--surface-subblock)',
                      color: active ? 'var(--brand-primary-fg)' : 'var(--text-secondary)',
                      border: `1px solid ${active ? 'var(--brand-primary)' : 'var(--border-structural)'}`,
                      '&:hover': {
                        backgroundColor: active ? 'var(--brand-primary-hover)' : 'var(--surface-subblock-hover)',
                        color: active ? 'var(--brand-primary-fg)' : 'var(--text-primary)',
                      },
                    }}
                  >
                    <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                      {btn.fullLabel}
                    </Box>
                    <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                      {btn.shortLabel}
                    </Box>
                  </Button>
                );
              })}

              <Tooltip title={randomMode ? t('homeVariantRandomOn') : t('homeVariantRandomOff')} arrow>
                <Button
                  size="small"
                  onClick={toggleRandomRotation}
                  startIcon={<Shuffle size={13} />}
                  sx={{
                    minWidth: 'auto',
                    px: { xs: 1.1, sm: 1.4 },
                    py: 0.35,
                    borderRadius: 'var(--radius-pill)',
                    fontSize: { xs: '0.72rem', sm: '0.75rem' },
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    flexShrink: 0,
                    backgroundColor: randomMode ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                    color: randomMode ? 'var(--brand-secondary)' : 'var(--text-primary)',
                    border: `1px solid ${randomMode ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                    '&:hover': {
                      backgroundColor: randomMode ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock-hover)',
                      color: randomMode ? 'var(--brand-secondary)' : 'var(--text-primary)',
                    },
                  }}
                >
                  {t('homeVariantRandom')}
                </Button>
              </Tooltip>

              <Tooltip title={t('homeVariantHide')} arrow>
                <IconButton
                  size="small"
                  onClick={() => setBarVisible(false)}
                  aria-label={t('homeVariantHide')}
                  sx={{ color: 'var(--text-muted)', p: 0.45, flexShrink: 0 }}
                >
                  <X size={14} />
                </IconButton>
              </Tooltip>
            </Stack>
          </Container>
        </Box>
      ) : (
        <Tooltip title={t('homeVariantLabel')} arrow>
          <IconButton
            onClick={() => setBarVisible(true)}
            aria-label={t('homeVariantLabel')}
            sx={{
              position: 'fixed',
              right: 16,
              bottom: 16,
              zIndex: 1200,
              backgroundColor: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
              color: 'var(--text-primary)',
              boxShadow: 'var(--shadow-elevated)',
              '&:hover': { backgroundColor: 'var(--surface-card-hover)' },
            }}
          >
            <SlidersHorizontal size={16} />
          </IconButton>
        </Tooltip>
      )}

      <Suspense
        fallback={
          <Box
            sx={{
              minHeight: '100vh',
              backgroundColor: 'var(--surface-canvas)',
            }}
          />
        }
      >
        {variant === 'a' && <LandingOptionA />}
        {variant === 'b' && <LandingOptionB />}
        {variant === 'c' && <LandingOptionC />}
      </Suspense>
    </Box>
  );
}
