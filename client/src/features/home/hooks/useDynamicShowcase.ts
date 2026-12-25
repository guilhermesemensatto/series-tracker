import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Shows, type ShowcaseApiItem } from '../../../lib/api/agent';
import { useI18n } from '../../../app/i18n/i18nContext';
import {
  ANCHOR_SHOWCASE,
  FALLBACK_DYNAMIC_POOL,
  type ShowcaseTitle,
} from '../data/landingShowcaseData';

const LAST_DYNAMIC_IDS_KEY = 'st_last_showcase_dynamic_ids';

function toShowcaseTitle(item: ShowcaseApiItem): ShowcaseTitle {
  const isMovie = item.mediaType === 'movie';
  return {
    id: item.id,
    title: item.title,
    year: item.year,
    mediaType: item.mediaType,
    poster: item.posterUrl,
    backdrop: item.backdropUrl,
    statusKey: isMovie ? 'statusPlanToWatch' : 'statusWatching',
    statusColor: isMovie ? 'var(--brand-primary-text)' : 'var(--brand-secondary)',
    rating: item.voteAverage.toFixed(1),
    isTrending: true,
  };
}

/**
 * Deterministic shuffle from a per-visit numeric seed so items rotate cleanly on every
 * fresh visit/reload without jumping mid-render when React re-renders.
 */
function seededShuffle<T>(items: T[], seed: number): T[] {
  const arr = [...items];
  let s = seed;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function readLastDynamicIds(): Set<number> {
  try {
    const raw = localStorage.getItem(LAST_DYNAMIC_IDS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(Number)) : new Set();
  } catch {
    return new Set();
  }
}

/**
 * Provides:
 * - `heroCards`: exactly 6 cards = 3 Fixed Anchors (Breaking Bad, The Boys, Stranger Things)
 *   interleaved with 3 Dynamic Trending items (mix of live TMDB TV & Movies) that rotate on every visit.
 * - `cinemaBackdrops`: curated + live trending backdrops for Auth Split-Screen & Glassmorphism layouts.
 * - `posterWall`: 12+ posters for the Auth Poster Wall marquee layout.
 */
export function useDynamicShowcase() {
  const { lang } = useI18n();
  const [visitSeed] = useState(() => Math.floor(Math.random() * 1_000_000) + 1);
  const [previousIds] = useState<Set<number>>(readLastDynamicIds);

  const { data: liveItems } = useQuery({
    queryKey: ['public-showcase', lang],
    queryFn: () => Shows.showcase(lang),
    staleTime: 1000 * 60 * 30,
    gcTime: 1000 * 60 * 60,
    retry: false,
    refetchOnWindowFocus: false,
  });

  return useMemo(() => {
    const liveTitles =
      liveItems && liveItems.length >= 3
        ? liveItems.map(toShowcaseTitle)
        : FALLBACK_DYNAMIC_POOL;

    // Prefer items not shown on the immediately previous visit so every visit feels fresh
    const freshPool = liveTitles.filter((item) => !previousIds.has(item.id));
    const sourcePool = freshPool.length >= 3 ? freshPool : liveTitles;

    const shuffledTv = seededShuffle(
      sourcePool.filter((i) => i.mediaType === 'tv'),
      visitSeed,
    );
    const shuffledMovies = seededShuffle(
      sourcePool.filter((i) => i.mediaType === 'movie'),
      visitSeed + 37,
    );

    // Pick 3 dynamic slots balancing TV Series & Movies (2+1 or 1+2 depending on seed parity)
    const wantTwoMovies = visitSeed % 2 === 0;
    const picked: ShowcaseTitle[] = [];

    if (wantTwoMovies) {
      picked.push(...shuffledMovies.slice(0, 2), ...shuffledTv.slice(0, 1));
    } else {
      picked.push(...shuffledTv.slice(0, 2), ...shuffledMovies.slice(0, 1));
    }

    // Top up to 3 if one category had fewer items
    if (picked.length < 3) {
      const usedIds = new Set(picked.map((p) => p.id));
      for (const fallback of seededShuffle(liveTitles, visitSeed + 91)) {
        if (!usedIds.has(fallback.id)) {
          picked.push(fallback);
          usedIds.add(fallback.id);
          if (picked.length === 3) break;
        }
      }
    }

    // Persist chosen dynamic IDs so the next visit rotates them
    try {
      localStorage.setItem(LAST_DYNAMIC_IDS_KEY, JSON.stringify(picked.map((p) => p.id)));
    } catch {
      // ignore storage quota issues
    }

    // Interleave 3 Fixed Anchors + 3 Live Dynamic Trending Slots = 6 balanced cards
    const heroCards: ShowcaseTitle[] = [
      ANCHOR_SHOWCASE[0], // Breaking Bad
      picked[0],
      ANCHOR_SHOWCASE[1], // The Boys
      picked[1],
      ANCHOR_SHOWCASE[2], // Stranger Things
      picked[2],
    ].filter(Boolean);

    // Combine Anchors + Live Pool (deduplicated) for Auth Backdrops & Poster Wall
    const seen = new Set<number>();
    const combinedPool: ShowcaseTitle[] = [];
    for (const item of [...picked, ...ANCHOR_SHOWCASE, ...liveTitles, ...FALLBACK_DYNAMIC_POOL]) {
      if (!seen.has(item.id) && item.poster && item.backdrop) {
        seen.add(item.id);
        combinedPool.push(item);
      }
    }

    return {
      heroCards,
      cinemaBackdrops: combinedPool.slice(0, 6),
      posterWall: combinedPool.slice(0, 12),
      isLiveFromApi: Boolean(liveItems && liveItems.length >= 3),
    };
  }, [liveItems, visitSeed, previousIds]);
}
