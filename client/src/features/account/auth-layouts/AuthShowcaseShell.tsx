import { useState, type ReactNode } from 'react';
import { useDynamicShowcase } from '../../home/hooks/useDynamicShowcase';
import AuthSplitCinema from './AuthSplitCinema';
import AuthFullGlass from './AuthFullGlass';
import AuthPosterWall from './AuthPosterWall';

export type AuthVariant = '1' | '2' | '3';

const LAST_AUTH_VARIANT_KEY = 'st_auth_last_variant';
const SESSION_AUTH_VARIANT_KEY = 'st_auth_session_variant';
const ALL_AUTH_VARIANTS: AuthVariant[] = ['1', '2', '3'];

function pickSilentAuthVariant(): AuthVariant {
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('authVariant')?.toLowerCase();

  if (forced === '1' || forced === '2' || forced === '3') {
    return forced;
  }

  if (forced !== 'random') {
    try {
      const sessionPick = sessionStorage.getItem(SESSION_AUTH_VARIANT_KEY);
      if (sessionPick === '1' || sessionPick === '2' || sessionPick === '3') {
        return sessionPick;
      }
    } catch {
      // ignore
    }
  }

  let previous: AuthVariant | null = null;
  try {
    const stored = localStorage.getItem(LAST_AUTH_VARIANT_KEY);
    if (stored === '1' || stored === '2' || stored === '3') {
      previous = stored;
    }
  } catch {
    // ignore
  }

  const pool = previous ? ALL_AUTH_VARIANTS.filter((v) => v !== previous) : ALL_AUTH_VARIANTS;
  const picked = pool[Math.floor(Math.random() * pool.length)];

  try {
    localStorage.setItem(LAST_AUTH_VARIANT_KEY, picked);
    sessionStorage.setItem(SESSION_AUTH_VARIANT_KEY, picked);
  } catch {
    // ignore
  }

  return picked;
}

interface AuthShowcaseShellProps {
  mode: 'login' | 'register';
  children: ReactNode;
}

export default function AuthShowcaseShell({ mode, children }: AuthShowcaseShellProps) {
  const [variant] = useState<AuthVariant>(pickSilentAuthVariant);
  const { cinemaBackdrops, posterWall } = useDynamicShowcase();

  const props = {
    mode,
    backdrops: cinemaBackdrops,
    posters: posterWall,
    children,
  };

  if (variant === '2') return <AuthFullGlass {...props} />;
  if (variant === '3') return <AuthPosterWall {...props} />;
  return <AuthSplitCinema {...props} />;
}
