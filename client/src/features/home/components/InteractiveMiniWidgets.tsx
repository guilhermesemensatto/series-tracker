import { useState } from 'react';
import { Box, Button, Chip, Stack, Typography } from '@mui/material';
import {
  BookOpen,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  Flame,
  Heart,
  MessageSquare,
  ShieldAlert,
  Sparkles,
  Star,
} from 'lucide-react';
import { useI18n } from '../../../app/i18n/i18nContext';
import {
  CANONICAL_SCENES,
  ENDED_DEMO_ITEMS,
  OZYMANDIAS_STILLS,
  UPCOMING_DEMO_ITEMS,
} from '../data/landingShowcaseData';
import { useDynamicShowcase } from '../hooks/useDynamicShowcase';

/**
 * Widget 1 — Mental Clutter -> Calm Release Radar & Ended Series
 * Interactive status filter + upcoming air-date countdowns.
 */
export function ReleaseRadarWidget({ compact = false }: { compact?: boolean }) {
  const { t, lang } = useI18n();
  const { heroCards } = useDynamicShowcase();
  const [filter, setFilter] = useState<'all' | 'watching' | 'completed'>('all');

  const filteredShows = heroCards
    .filter((s) => {
      if (filter === 'watching') return s.statusKey === 'statusWatching' || s.isTrending;
      if (filter === 'completed') return s.statusKey === 'statusCompleted';
      return true;
    })
    .slice(0, compact ? 4 : 6);

  return (
    <Box
      className="dual-cue-card"
      sx={{
        p: { xs: 2, sm: 2.25 },
        backgroundColor: 'var(--surface-card)',
        width: '100%',
      }}
    >
      {/* Top Upcoming Radar Strip */}
      <Stack
        direction="row"
        sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}
      >
        <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
          <CalendarClock size={16} color="var(--brand-secondary)" />
          <Typography
            variant="subtitle2"
            sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.88rem' }}
          >
            {t('sidebarUpcomingTitle')}
          </Typography>
        </Stack>
        <Chip
          size="small"
          label={lang === 'pt-BR' ? 'Esta semana · 2' : 'This week · 2'}
          className="tabular-nums"
          sx={{
            height: 22,
            fontSize: '0.68rem',
            fontWeight: 700,
            backgroundColor: 'var(--brand-secondary-soft)',
            color: 'var(--brand-secondary)',
            border: '1px solid var(--brand-secondary-border)',
          }}
        />
      </Stack>

      <Stack spacing={1} sx={{ mb: 2 }}>
        {UPCOMING_DEMO_ITEMS.map((item) => (
          <Box
            key={item.show}
            sx={{
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
              p: 1,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--surface-subblock)',
              border: `1px solid ${item.highlight ? 'var(--brand-secondary-border)' : 'var(--border-subtle)'}`,
            }}
          >
            <Box
              className="tabular-nums"
              sx={{
                width: 40,
                py: 0.45,
                textAlign: 'center',
                borderRadius: 'var(--radius-xs)',
                backgroundColor: item.highlight ? 'var(--brand-primary-soft)' : 'var(--surface-card)',
                border: `1px solid ${item.highlight ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                flexShrink: 0,
              }}
            >
              <Typography sx={{ fontSize: '0.58rem', fontWeight: 700, color: 'var(--text-muted)', lineHeight: 1 }}>
                {item.month}
              </Typography>
              <Typography sx={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.15 }}>
                {item.day}
              </Typography>
            </Box>

            <Box
              component="img"
              src={item.poster}
              alt={item.show}
              loading="lazy"
              sx={{
                width: 30,
                height: 45,
                borderRadius: '4px',
                objectFit: 'cover',
                flexShrink: 0,
              }}
            />

            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="body2" noWrap sx={{ fontWeight: 700, fontSize: '0.82rem' }}>
                {item.show}
              </Typography>
              <Typography variant="caption" noWrap sx={{ display: 'block', color: 'var(--text-secondary)', fontSize: '0.72rem' }}>
                {item.episode}
              </Typography>
            </Box>

            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                fontWeight: 700,
                fontSize: '0.7rem',
                color: item.highlight ? 'var(--brand-secondary)' : 'var(--text-muted)',
                flexShrink: 0,
              }}
            >
              {lang === 'pt-BR' ? item.dayBadgePt : item.dayBadgeEn}
            </Typography>
          </Box>
        ))}
      </Stack>

      {/* Interactive Filter Pills + Compact Library Grid */}
      <Stack direction="row" spacing={0.75} sx={{ mb: 1.25, flexWrap: 'wrap', gap: 0.75 }}>
        {(
          [
            { id: 'all', label: t('statusAll') },
            { id: 'watching', label: t('statusWatching') },
            { id: 'completed', label: t('statusCompleted') },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <Chip
              key={tab.id}
              clickable
              size="small"
              label={tab.label}
              onClick={() => setFilter(tab.id)}
              sx={{
                height: 24,
                fontSize: '0.71rem',
                fontWeight: 600,
                backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
              }}
            />
          );
        })}
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'repeat(3, minmax(0, 1fr))',
            sm: `repeat(${Math.min(filteredShows.length || 3, compact ? 4 : 6)}, minmax(0, 1fr))`,
          },
          gap: 1,
        }}
      >
        {filteredShows.map((show) => (
          <Box
            key={show.id}
            sx={{
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
              backgroundColor: 'var(--surface-subblock)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            <Box sx={{ position: 'relative', aspectRatio: '2 / 3', width: '100%' }}>
              <Box
                component="img"
                src={show.poster}
                alt={show.title}
                loading="lazy"
                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
              {show.isTrending && (
                <Box
                  sx={{
                    position: 'absolute',
                    top: 4,
                    left: 4,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.25,
                    px: 0.45,
                    py: 0.15,
                    borderRadius: '4px',
                    backgroundColor: 'rgba(14, 16, 22, 0.86)',
                    color: '#ff8b7a',
                    fontSize: '0.55rem',
                    fontWeight: 800,
                  }}
                >
                  <Flame size={8} />
                  {t('homeTrendingBadge')}
                </Box>
              )}
              {show.pct !== undefined && (
                <Box
                  sx={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    height: 3,
                    backgroundColor: 'rgba(0,0,0,0.45)',
                  }}
                >
                  <Box sx={{ height: '100%', width: `${show.pct}%`, backgroundColor: show.statusColor }} />
                </Box>
              )}
            </Box>
            <Box sx={{ px: 0.75, py: 0.55 }}>
              <Typography variant="caption" noWrap sx={{ display: 'block', fontWeight: 700, fontSize: '0.68rem', color: 'var(--text-primary)' }}>
                {show.title}
              </Typography>
              <Typography variant="caption" className="tabular-nums" sx={{ fontSize: '0.63rem', color: show.statusColor, fontWeight: 600 }}>
                {show.progress ?? `★ ${show.rating}`}
              </Typography>
            </Box>
          </Box>
        ))}
      </Box>

      {/* Mini Ended Series footer strip */}
      <Stack
        direction="row"
        spacing={1}
        sx={{
          mt: 1.5,
          pt: 1.25,
          borderTop: '1px solid var(--border-subtle)',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 0.75,
        }}
      >
        <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center' }}>
          <Flag size={13} color="var(--status-completed-fg)" />
          <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--text-secondary)', fontSize: '0.72rem' }}>
            {t('sidebarEndedTitle')}:
          </Typography>
        </Stack>
        <Stack direction="row" spacing={0.75}>
          {ENDED_DEMO_ITEMS.map((e) => (
            <Typography key={e.show} variant="caption" sx={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              {e.show} ({lang === 'pt-BR' ? e.endedPt : e.endedEn})
            </Typography>
          ))}
        </Stack>
      </Stack>
    </Box>
  );
}

/**
 * Widget 2 — Iconic Breaking Bad S05E14 "Ozymandias" Interactive Episode X-Ray
 * Real clickable TMDB stills switcher + clickable Wikipedia Spoiler Shield!
 */
export function OzymandiasXRayWidget() {
  const { t, lang } = useI18n();
  const [stillIdx, setStillIdx] = useState(0);
  const [spoilerRevealed, setSpoilerRevealed] = useState(false);

  const activeStill = OZYMANDIAS_STILLS[stillIdx];

  return (
    <Box
      className="dual-cue-card"
      sx={{
        p: { xs: 1.5, sm: 2 },
        backgroundColor: 'var(--surface-card)',
        width: '100%',
      }}
    >
      {/* Header */}
      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1.25, gap: 1 }}>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Box
            sx={{
              width: 30,
              height: 30,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-primary-soft)',
              border: '1px solid var(--brand-primary-border)',
              color: 'var(--brand-primary-text)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Sparkles size={15} />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="caption"
              className="tabular-nums"
              sx={{
                display: 'block',
                fontSize: '0.66rem',
                fontWeight: 700,
                letterSpacing: '0.08em',
                color: 'var(--brand-secondary)',
                textTransform: 'uppercase',
              }}
            >
              {t('insightsTitle')} · S05E14
            </Typography>
            <Typography
              variant="subtitle1"
              noWrap
              sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', lineHeight: 1.2 }}
            >
              Ozymandias
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={0.6} sx={{ flexShrink: 0 }}>
          <Box
            className="tabular-nums"
            sx={{
              px: 0.85,
              py: 0.3,
              borderRadius: 'var(--radius-xs)',
              backgroundColor: 'var(--accent-rating-soft)',
              border: '1px solid rgba(245, 184, 65, 0.45)',
              color: 'var(--accent-rating)',
              fontSize: '0.7rem',
              fontWeight: 800,
            }}
          >
            IMDb 10.0
          </Box>
          <Box
            className="tabular-nums"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.35,
              px: 0.85,
              py: 0.3,
              borderRadius: 'var(--radius-xs)',
              backgroundColor: 'var(--brand-secondary-soft)',
              border: '1px solid var(--brand-secondary-border)',
              color: 'var(--brand-secondary)',
              fontSize: '0.7rem',
              fontWeight: 700,
            }}
          >
            <Star size={11} fill="currentColor" />
            9.3
          </Box>
        </Stack>
      </Stack>

      {/* Main 16:9 Canonical Still */}
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          maxHeight: { md: 270, lg: 300 },
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          border: '1px solid var(--border-structural)',
          backgroundColor: '#0c0e13',
        }}
      >
        <Box
          component="img"
          src={activeStill.url}
          alt={`Breaking Bad Ozymandias - ${activeStill.labelEn}`}
          sx={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            transition: 'opacity 180ms ease',
          }}
        />
        <Box
          sx={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            px: 1.5,
            py: 0.85,
            background: 'linear-gradient(180deg, transparent 0%, rgba(10,12,16,0.88) 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Typography variant="caption" sx={{ color: '#f4f2ee', fontWeight: 600, fontSize: '0.72rem' }}>
            {lang === 'pt-BR' ? activeStill.labelPt : activeStill.labelEn}
          </Typography>
          <Typography variant="caption" className="tabular-nums" sx={{ color: 'rgba(244,242,238,0.8)', fontSize: '0.68rem' }}>
            Sep 15, 2013 · 48 min
          </Typography>
        </Box>
      </Box>

      {/* Interactive Still Thumbnails */}
      <Box
        sx={{
          mt: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gap: 0.85,
        }}
      >
        {OZYMANDIAS_STILLS.map((st, idx) => {
          const selected = idx === stillIdx;
          return (
            <Box
              key={st.id}
              component="button"
              type="button"
              onClick={() => setStillIdx(idx)}
              aria-label={lang === 'pt-BR' ? st.labelPt : st.labelEn}
              sx={{
                p: 0,
                cursor: 'pointer',
                aspectRatio: '16 / 9',
                borderRadius: 'var(--radius-xs)',
                overflow: 'hidden',
                border: selected ? '2px solid var(--brand-secondary)' : '1px solid var(--border-structural)',
                opacity: selected ? 1 : 0.65,
                transition: 'opacity 140ms ease, border-color 140ms ease',
                backgroundColor: '#0c0e13',
                '&:hover': { opacity: 1 },
              }}
            >
              <Box
                component="img"
                src={st.url}
                alt={st.labelEn}
                loading="lazy"
                sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            </Box>
          );
        })}
      </Box>

      {/* Official One-Line Teaser vs Full Wikipedia Plot Behind Spoiler Shield */}
      <Box
        sx={{
          mt: 1.5,
          p: 1.25,
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--surface-subblock)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontSize: '0.64rem', fontWeight: 700, letterSpacing: '0.07em', color: 'var(--text-muted)', textTransform: 'uppercase' }}
        >
          {t('insightsTeaserHeading')}
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.3, fontSize: '0.8rem', color: 'var(--text-secondary)', fontStyle: 'italic' }}>
          “{t('storyOzyTeaser')}”
        </Typography>
      </Box>

      <Box
        sx={{
          mt: 1.1,
          p: 1.35,
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--surface-subblock)',
          border: `1px solid ${spoilerRevealed ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.75, gap: 1 }}>
          <Stack direction="row" spacing={0.65} sx={{ alignItems: 'center' }}>
            <BookOpen size={14} color="var(--brand-secondary)" />
            <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.75rem', color: 'var(--text-primary)' }}>
              {t('insightsPlotHeading')}
            </Typography>
          </Stack>
          <Chip
            size="small"
            label={lang === 'pt-BR' ? 'Wikipédia (PT)' : 'Wikipedia (EN)'}
            sx={{
              height: 20,
              fontSize: '0.64rem',
              fontWeight: 700,
              backgroundColor: 'var(--surface-card)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-structural)',
            }}
          />
        </Stack>

        <Box sx={{ position: 'relative' }}>
          <Typography
            variant="body2"
            sx={{
              fontSize: '0.78rem',
              lineHeight: 1.55,
              color: 'var(--text-primary)',
              filter: spoilerRevealed ? 'none' : 'blur(6px)',
              userSelect: spoilerRevealed ? 'auto' : 'none',
              transition: 'filter 220ms ease',
            }}
          >
            {t('storyOzyPlot')}
          </Typography>

          {!spoilerRevealed ? (
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Button
                size="small"
                variant="contained"
                onClick={() => setSpoilerRevealed(true)}
                startIcon={<Eye size={14} />}
                sx={{
                  px: 1.75,
                  py: 0.6,
                  fontSize: '0.74rem',
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  boxShadow: 'var(--shadow-card)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {t('insightsRevealPlot')}
              </Button>
            </Box>
          ) : (
            <Button
              size="small"
              onClick={() => setSpoilerRevealed(false)}
              startIcon={<EyeOff size={13} />}
              sx={{ mt: 0.75, px: 0.75, py: 0.2, fontSize: '0.7rem', color: 'var(--text-muted)' }}
            >
              {lang === 'pt-BR' ? 'Ocultar spoiler' : 'Hide spoiler'}
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
}

type DateModeId = 'unknownPast' | 'airDate' | 'custom' | 'now';

const DATE_BARS: Record<DateModeId, number[]> = {
  unknownPast: [22, 34, 28, 42, 30, 48, 36],
  airDate: [58, 66, 74, 70, 82, 64, 30],
  custom: [24, 30, 76, 40, 28, 36, 32],
  now: [20, 26, 22, 28, 24, 26, 100],
};

/**
 * Widget 3 — Interactive 4-Mode Retroactive Watch Date Selector (Better Call Saul)
 */
export function RetroactiveDateWidget() {
  const { t } = useI18n();
  const [mode, setMode] = useState<DateModeId>('unknownPast');

  const options: { id: DateModeId; label: string; impact: string; color: string }[] = [
    {
      id: 'unknownPast',
      label: t('watchDateUnknownPast'),
      impact: t('storyDateSimClean'),
      color: 'var(--status-completed-fg)',
    },
    {
      id: 'airDate',
      label: t('watchDateAirDate'),
      impact: t('storyDateSimAir'),
      color: 'var(--brand-secondary)',
    },
    {
      id: 'custom',
      label: t('watchDateCustom'),
      impact: t('storyDateSimCustom'),
      color: 'var(--status-plan-fg)',
    },
    {
      id: 'now',
      label: t('watchDateNow'),
      impact: t('storyDateSimToday'),
      color: 'var(--brand-primary-text)',
    },
  ];

  const activeOpt = options.find((o) => o.id === mode) ?? options[0];
  const bars = DATE_BARS[mode];

  return (
    <Box
      className="dual-cue-card"
      sx={{
        p: { xs: 1.5, sm: 2 },
        backgroundColor: 'var(--surface-card)',
        width: '100%',
      }}
    >
      {/* Compact Show Banner */}
      <Box
        sx={{
          position: 'relative',
          height: 92,
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          mb: 1.5,
          border: '1px solid var(--border-structural)',
        }}
      >
        <Box
          component="img"
          src={CANONICAL_SCENES.betterCallSaulStill}
          alt="Better Call Saul"
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(12,14,19,0.92) 0%, rgba(12,14,19,0.45) 100%)',
            px: 1.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Box>
            <Typography variant="subtitle2" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: '#f4f2ee' }}>
              Better Call Saul
            </Typography>
            <Typography variant="caption" className="tabular-nums" sx={{ color: 'rgba(244,242,238,0.8)' }}>
              63 / 63 eps · 51h 24m
            </Typography>
          </Box>
          <Chip
            size="small"
            icon={<CheckCircle2 size={12} />}
            label={t('seasonCompleted')}
            sx={{
              height: 24,
              fontSize: '0.68rem',
              fontWeight: 700,
              backgroundColor: 'rgba(17, 25, 22, 0.85)',
              color: '#3dd68c',
              border: '1px solid rgba(61, 214, 140, 0.5)',
              '& .MuiChip-icon': { color: '#3dd68c' },
            }}
          />
        </Box>
      </Box>

      {/* 4 Interactive Date Mode Buttons */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
          gap: 0.85,
          mb: 1.5,
        }}
      >
        {options.map((opt) => {
          const active = opt.id === mode;
          return (
            <Box
              key={opt.id}
              component="button"
              type="button"
              onClick={() => setMode(opt.id)}
              sx={{
                textAlign: 'left',
                cursor: 'pointer',
                p: 1,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                color: 'var(--text-primary)',
                display: 'flex',
                alignItems: 'center',
                gap: 0.85,
                transition: 'border-color 140ms ease, background-color 140ms ease',
                '&:hover': { borderColor: 'var(--border-strong)' },
              }}
            >
              {opt.id === 'now' ? (
                <Clock size={14} color={active ? 'var(--brand-primary-text)' : 'var(--text-muted)'} />
              ) : (
                <Calendar size={14} color={active ? 'var(--brand-primary-text)' : 'var(--text-muted)'} />
              )}
              <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.73rem', lineHeight: 1.25 }}>
                {opt.label}
              </Typography>
            </Box>
          );
        })}
      </Box>

      {/* Reactive Mini Timeline Graph */}
      <Box
        sx={{
          p: 1.35,
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--surface-subblock)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, gap: 1 }}>
          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
            {t('storyDateSimTimelineImpact')}
          </Typography>
          <Typography variant="caption" sx={{ fontWeight: 700, fontSize: '0.72rem', color: activeOpt.color }}>
            {activeOpt.impact}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.9, height: 64, pt: 1 }}>
          {bars.map((val, idx) => {
            const isTodaySpike = mode === 'now' && idx === bars.length - 1;
            return (
              <Box key={idx} sx={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end' }}>
                <Box
                  sx={{
                    width: '100%',
                    height: `${val}%`,
                    borderRadius: '4px 4px 0 0',
                    backgroundColor: isTodaySpike ? 'var(--brand-primary)' : activeOpt.color,
                    opacity: isTodaySpike ? 1 : 0.82,
                    transition: 'height 260ms var(--ease-standard), background-color 200ms ease',
                  }}
                />
              </Box>
            );
          })}
        </Box>
      </Box>
    </Box>
  );
}

/**
 * Widget 4 — 3-Level Anonymous Community Notes with Live Spoiler Unblur & Like
 */
export function CommunityNotesWidget() {
  const { t, lang } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const [liked, setLiked] = useState(false);
  const [level, setLevel] = useState<'series' | 'season' | 'episode'>('season');

  const levels = [
    { id: 'series' as const, label: t('badgeSeries') },
    { id: 'season' as const, label: t('seasonLabel') },
    { id: 'episode' as const, label: lang === 'pt-BR' ? 'Episódio' : 'Episode' },
  ];

  return (
    <Box
      className="dual-cue-card"
      sx={{
        p: { xs: 1.5, sm: 2 },
        backgroundColor: 'var(--surface-card)',
        width: '100%',
      }}
    >
      {/* Canonical Frame Header */}
      <Box
        sx={{
          position: 'relative',
          height: 86,
          borderRadius: 'var(--radius-sm)',
          overflow: 'hidden',
          mb: 1.5,
          border: '1px solid var(--border-structural)',
        }}
      >
        <Box
          component="img"
          src={CANONICAL_SCENES.theBoysBackdrop}
          alt="The Boys"
          loading="lazy"
          sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(90deg, rgba(12,14,19,0.92) 0%, rgba(12,14,19,0.45) 100%)',
            px: 1.75,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
            <MessageSquare size={16} color="#2ec4b6" />
            <Typography variant="subtitle2" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: '#f4f2ee' }}>
              The Boys · {t('notesFilterCommunity')}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={0.5}>
            {levels.map((lv) => (
              <Chip
                key={lv.id}
                clickable
                size="small"
                onClick={() => setLevel(lv.id)}
                label={lv.label}
                sx={{
                  height: 22,
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  backgroundColor: level === lv.id ? 'var(--brand-primary)' : 'rgba(17,19,24,0.72)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.2)',
                }}
              />
            ))}
          </Stack>
        </Box>
      </Box>

      {/* Community Spoiler Note */}
      <Box
        sx={{
          p: 1.5,
          borderRadius: 'var(--radius-sm)',
          backgroundColor: 'var(--surface-subblock)',
          border: '1px solid var(--border-structural)',
        }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1, gap: 1 }}>
          <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
            <Box
              sx={{
                width: 26,
                height: 26,
                borderRadius: '50%',
                backgroundColor: 'var(--brand-primary-soft)',
                border: '1px solid var(--brand-primary-border)',
                color: 'var(--brand-primary-text)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '0.7rem',
                fontWeight: 800,
              }}
            >
              CD
            </Box>
            <Box>
              <Typography variant="caption" sx={{ display: 'block', fontWeight: 700, color: 'var(--brand-secondary)', fontSize: '0.75rem' }}>
                @crimson_director_482
              </Typography>
              <Typography variant="caption" sx={{ fontSize: '0.66rem', color: 'var(--text-muted)' }}>
                {t('storySampleNoteScope')}
              </Typography>
            </Box>
          </Stack>

          <Chip
            size="small"
            icon={<ShieldAlert size={11} />}
            label={t('notesSpoilerBadge')}
            sx={{
              height: 22,
              fontSize: '0.66rem',
              fontWeight: 700,
              backgroundColor: 'var(--status-dropped-bg)',
              color: 'var(--status-dropped-fg)',
              border: '1px solid var(--status-dropped-border)',
              '& .MuiChip-icon': { color: 'var(--status-dropped-fg)' },
            }}
          />
        </Stack>

        <Box sx={{ position: 'relative', my: 0.75 }}>
          <Typography
            variant="body2"
            sx={{
              fontSize: '0.8rem',
              lineHeight: 1.55,
              color: 'var(--text-primary)',
              filter: revealed ? 'none' : 'blur(6px)',
              userSelect: revealed ? 'auto' : 'none',
              transition: 'filter 200ms ease',
            }}
          >
            {t('storySampleNoteText')}
          </Typography>

          {!revealed && (
            <Box sx={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Button
                size="small"
                variant="contained"
                onClick={() => setRevealed(true)}
                startIcon={<Eye size={13} />}
                sx={{
                  fontSize: '0.72rem',
                  px: 1.5,
                  py: 0.45,
                  backgroundColor: 'var(--brand-primary)',
                  color: 'var(--brand-primary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                }}
              >
                {t('notesSpoilerReveal')}
              </Button>
            </Box>
          )}
        </Box>

        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mt: 1.25 }}>
          <Button
            size="small"
            onClick={() => setLiked((prev) => !prev)}
            startIcon={<Heart size={13} fill={liked ? 'currentColor' : 'none'} />}
            className="tabular-nums"
            sx={{
              px: 1.1,
              py: 0.3,
              fontSize: '0.74rem',
              borderRadius: 'var(--radius-pill)',
              color: liked ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
              backgroundColor: liked ? 'var(--brand-primary-soft)' : 'var(--surface-card)',
              border: `1px solid ${liked ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
            }}
          >
            {liked ? 43 : 42}
          </Button>

          {revealed && (
            <Button
              size="small"
              onClick={() => setRevealed(false)}
              sx={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}
            >
              {lang === 'pt-BR' ? 'Desfocar' : 'Blur'}
            </Button>
          )}
        </Stack>
      </Box>
    </Box>
  );
}
