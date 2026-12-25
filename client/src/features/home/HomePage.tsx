import { lazy, Suspense, useState } from 'react';
import { Box } from '@mui/material';
import type { LandingVariant } from './data/landingShowcaseData';

const LandingOptionA = lazy(() => import('./variants/LandingOptionA'));
const LandingOptionB = lazy(() => import('./variants/LandingOptionB'));
const LandingOptionC = lazy(() => import('./variants/LandingOptionC'));

const LAST_VARIANT_KEY = 'st_landing_last_variant';
const ALL_VARIANTS: LandingVariant[] = ['a', 'b', 'c'];

function pickSilentRotatedVariant(): LandingVariant {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('variant')?.toLowerCase();

  if (forced === 'a' || forced === 'b' || forced === 'c') {
    return forced;
  }

  let previous: LandingVariant | null = null;
  try {
    const stored = localStorage.getItem(LAST_VARIANT_KEY);
    if (stored === 'a' || stored === 'b' || stored === 'c') {
      previous = stored;
    }
  } catch {
    // ignore storage errors
  }

  const pool = previous ? ALL_VARIANTS.filter((v) => v !== previous) : ALL_VARIANTS;
  const picked = pool[Math.floor(Math.random() * pool.length)];

  try {
    localStorage.setItem(LAST_VARIANT_KEY, picked);
  } catch {
    // ignore storage errors
  }

  return picked;
}

export default function HomePage() {
  const [variant] = useState<LandingVariant>(pickSilentRotatedVariant);

  return (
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
  );
}
