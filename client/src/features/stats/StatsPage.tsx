import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Box, Container, Skeleton, Stack, Typography } from '@mui/material';
import { BarChart3, Clock, Flame, History, Play, Star, Tv } from 'lucide-react';
import { Link } from 'react-router';
import type { EChartsCoreOption } from 'echarts/core';
import { Shows } from '../../lib/api/agent';
import type { ShowStatsData, WatchHistoryItem } from '../../lib/types/shows';
import { useAppTheme } from '../../app/theme/themeContext';
import { useI18n } from '../../app/i18n/i18nContext';
import { formatEpisodeCode } from '../shows/showStatusConfig';
import EChartBox from './EChartBox';

type TimeRange = '30d' | '90d' | '1y' | 'all';

function readCssToken(name: string, fallback: string): string {
  const val = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return val || fallback;
}

interface EChartsTooltipItem {
  name?: string;
  value?: number;
  marker?: string;
  percent?: number;
}

export default function StatsPage() {
  const { mode, palette } = useAppTheme();
  const { t, lang, translateStatus, translateGenre, formatDuration, formatDays, formatShortDate } =
    useI18n();

  const [stats, setStats] = useState<ShowStatsData | null>(null);
  const [history, setHistory] = useState<WatchHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState<TimeRange>('all');

  useEffect(() => {
    let active = true;
    Promise.all([Shows.stats(), Shows.history()])
      .then(([statsRes, historyRes]) => {
        if (!active) return;
        setStats(statsRes);
        setHistory(historyRes || []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const readThemeColors = () => ({
    textPrimary: readCssToken('--text-primary', '#f4f2ee'),
    textSecondary: readCssToken('--text-secondary', '#a7aebc'),
    textMuted: readCssToken('--text-muted', '#7b8496'),
    cardBg: readCssToken('--surface-card', '#1a1e26'),
    subblockBg: readCssToken('--surface-subblock', '#232935'),
    border: readCssToken('--border-structural', '#2e3646'),
    borderSubtle: readCssToken('--border-subtle', 'rgba(244,242,238,0.085)'),
    brandPrimary: readCssToken('--chart-1', readCssToken('--brand-primary', '#e85d4a')),
    brandSecondary: readCssToken('--chart-2', readCssToken('--brand-secondary', '#2ec4b6')),
    accentRating: readCssToken('--chart-3', readCssToken('--accent-rating', '#f5b841')),
    watching: readCssToken('--status-watching-fg', '#2ec4b6'),
    plan: readCssToken('--status-plan-fg', '#8b9bff'),
    completed: readCssToken('--status-completed-fg', '#3dd68c'),
    paused: readCssToken('--status-paused-fg', '#f5b841'),
    dropped: readCssToken('--status-dropped-fg', '#f47280'),
  });

  const [chartColors, setChartColors] = useState(readThemeColors);

  useLayoutEffect(() => {
    const frame = requestAnimationFrame(() => {
      setChartColors(readThemeColors());
    });
    return () => cancelAnimationFrame(frame);
  }, [mode, palette]);

  const filteredActivity = useMemo(() => {
    const raw = stats?.dailyActivity ?? [];
    if (range === 'all') return raw;
    const now = new Date();
    const days = range === '30d' ? 30 : range === '90d' ? 90 : 365;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return raw.filter((pt) => new Date(pt.date) >= cutoff);
  }, [stats, range]);

  const sharedTooltipStyle = useMemo(
    () => ({
      backgroundColor: chartColors.subblockBg,
      borderColor: chartColors.border,
      borderWidth: 1,
      textStyle: {
        color: chartColors.textPrimary,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 12,
      },
      extraCssText:
        'border-radius: 10px; box-shadow: 0 10px 26px rgba(0,0,0,0.35); font-variant-numeric: tabular-nums;',
    }),
    [chartColors],
  );

  // Small Multiple 1: Episodes per Day (Bar)
  const episodesOption = useMemo<EChartsCoreOption>(() => {
    const labels = filteredActivity.map((d) => formatShortDate(d.date));
    const values = filteredActivity.map((d) => d.episodes);
    const showSlider = labels.length > 14;
    const initialStartIdx = labels.length > 20 ? labels.length - 20 : 0;

    return {
      animationDuration: 380,
      grid: { top: 18, right: 16, bottom: showSlider ? 48 : 28, left: 42 },
      tooltip: {
        ...sharedTooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: EChartsTooltipItem | EChartsTooltipItem[]) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (!item) return '';
          return `<div style="font-weight:700;margin-bottom:4px">${item.name ?? ''}</div><div>${item.marker ?? ''} <strong>${item.value ?? 0}</strong> ${t('tooltipEpisodes')}</div>`;
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: chartColors.border } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: chartColors.borderSubtle, type: 'dashed' } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      ...(showSlider
        ? {
            dataZoom: [
              {
                type: 'slider',
                height: 16,
                bottom: 8,
                startValue: initialStartIdx,
                endValue: labels.length - 1,
                showDetail: false,
                brushSelect: false,
                borderColor: chartColors.border,
                fillerColor: `${chartColors.brandSecondary}33`,
                handleStyle: { color: chartColors.brandSecondary, borderColor: chartColors.brandSecondary },
                zoomOnMouseWheel: false,
                moveOnMouseWheel: false,
              },
            ],
          }
        : {}),
      series: [
        {
          type: 'bar',
          data: values,
          barMaxWidth: 26,
          itemStyle: {
            color: chartColors.brandSecondary,
            borderRadius: [5, 5, 0, 0],
          },
        },
      ],
    };
  }, [filteredActivity, chartColors, sharedTooltipStyle, formatShortDate, t]);

  // Small Multiple 2: Minutes Watched per Day (Area Line — separate scale)
  const minutesOption = useMemo<EChartsCoreOption>(() => {
    const labels = filteredActivity.map((d) => formatShortDate(d.date));
    const values = filteredActivity.map((d) => d.minutes);
    const showSlider = labels.length > 14;
    const initialStartIdx = labels.length > 20 ? labels.length - 20 : 0;

    return {
      animationDuration: 380,
      grid: { top: 18, right: 16, bottom: showSlider ? 48 : 28, left: 48 },
      tooltip: {
        ...sharedTooltipStyle,
        trigger: 'axis',
        formatter: (params: EChartsTooltipItem | EChartsTooltipItem[]) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (!item) return '';
          const mins = Number(item.value ?? 0);
          return `<div style="font-weight:700;margin-bottom:4px">${item.name ?? ''}</div><div>${item.marker ?? ''} <strong>${mins}</strong> ${t('tooltipMinutes')} (${formatDuration(mins)})</div>`;
        },
      },
      xAxis: {
        type: 'category',
        data: labels,
        axisLine: { lineStyle: { color: chartColors.border } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: chartColors.borderSubtle, type: 'dashed' } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      ...(showSlider
        ? {
            dataZoom: [
              {
                type: 'slider',
                height: 16,
                bottom: 8,
                startValue: initialStartIdx,
                endValue: labels.length - 1,
                showDetail: false,
                brushSelect: false,
                borderColor: chartColors.border,
                fillerColor: `${chartColors.brandPrimary}33`,
                handleStyle: { color: chartColors.brandPrimary, borderColor: chartColors.brandPrimary },
                zoomOnMouseWheel: false,
                moveOnMouseWheel: false,
              },
            ],
          }
        : {}),
      series: [
        {
          type: 'line',
          smooth: 0.32,
          symbolSize: 6,
          data: values,
          lineStyle: { color: chartColors.brandPrimary, width: 2.4 },
          itemStyle: { color: chartColors.brandPrimary },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${chartColors.brandPrimary}48` },
                { offset: 1, color: `${chartColors.brandPrimary}04` },
              ],
            },
          },
        },
      ],
    };
  }, [filteredActivity, chartColors, sharedTooltipStyle, formatShortDate, formatDuration, t]);

  // Small Multiple 3: Status Breakdown (Donut with centered total)
  const statusOption = useMemo<EChartsCoreOption>(() => {
    const colorMap: Record<string, string> = {
      Watching: chartColors.watching,
      PlanToWatch: chartColors.plan,
      Completed: chartColors.completed,
      Paused: chartColors.paused,
      Dropped: chartColors.dropped,
    };

    const items = (stats?.statusBreakdown ?? [])
      .filter((s) => s.count > 0)
      .map((s) => ({
        name: translateStatus(s.name),
        value: s.count,
        itemStyle: { color: colorMap[s.name] ?? chartColors.brandSecondary },
      }));

    const totalCount = items.reduce((acc, i) => acc + i.value, 0);

    return {
      animationDuration: 380,
      title: {
        text: String(totalCount),
        subtext: t('resultsTitles'),
        left: 'center',
        top: '35%',
        itemGap: 2,
        textStyle: {
          color: chartColors.textPrimary,
          fontFamily: 'Plus Jakarta Sans, Inter, sans-serif',
          fontSize: 22,
          fontWeight: 700,
        },
        subtextStyle: {
          color: chartColors.textMuted,
          fontFamily: 'Inter, sans-serif',
          fontSize: 11,
          fontWeight: 600,
        },
      },
      tooltip: {
        ...sharedTooltipStyle,
        trigger: 'item',
        formatter: (p: EChartsTooltipItem) =>
          `${p.marker ?? ''} <strong>${p.name ?? ''}</strong>: ${p.value ?? 0} ${t('tooltipTitles')} (${p.percent ?? 0}%)`,
      },
      legend: {
        bottom: 0,
        textStyle: { color: chartColors.textSecondary, fontSize: 11 },
        itemWidth: 10,
        itemHeight: 10,
        icon: 'circle',
      },
      series: [
        {
          type: 'pie',
          radius: ['54%', '76%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 5,
            borderColor: chartColors.cardBg,
            borderWidth: 2,
          },
          label: { show: false },
          data: items,
        },
      ],
    };
  }, [stats, chartColors, sharedTooltipStyle, translateStatus, t]);

  // Small Multiple 4: Top Genres (Horizontal Bar — Highlight & Dim)
  const genresOption = useMemo<EChartsCoreOption>(() => {
    const list = [...(stats?.genreBreakdown ?? [])].slice(0, 7).reverse();
    const maxVal = list.reduce((m, x) => Math.max(m, x.count), 0);

    return {
      animationDuration: 380,
      grid: { top: 8, right: 24, bottom: 16, left: 108 },
      tooltip: {
        ...sharedTooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: EChartsTooltipItem | EChartsTooltipItem[]) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (!item) return '';
          return `<strong>${item.name ?? ''}</strong>: ${item.value ?? 0} ${t('tooltipTitles')}`;
        },
      },
      xAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: chartColors.borderSubtle, type: 'dashed' } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      yAxis: {
        type: 'category',
        data: list.map((g) => translateGenre(g.name)),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: chartColors.textPrimary, fontSize: 11, fontWeight: 600 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 17,
          data: list.map((g) => ({
            value: g.count,
            itemStyle: {
              color: g.count === maxVal ? chartColors.brandPrimary : `${chartColors.brandSecondary}bf`,
              borderRadius: [0, 5, 5, 0],
            },
          })),
        },
      ],
    };
  }, [stats, chartColors, sharedTooltipStyle, translateGenre, t]);

  // Small Multiple 5: Rating Distribution (1–5 Stars)
  const ratingsOption = useMemo<EChartsCoreOption>(() => {
    const buckets = stats?.ratingDistribution ?? [1, 2, 3, 4, 5].map((r) => ({ rating: r, count: 0 }));

    return {
      animationDuration: 380,
      grid: { top: 18, right: 16, bottom: 28, left: 36 },
      tooltip: {
        ...sharedTooltipStyle,
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        formatter: (params: EChartsTooltipItem | EChartsTooltipItem[]) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (!item) return '';
          return `<strong>${item.name ?? ''}</strong>: ${item.value ?? 0} ${t('tooltipTitles')}`;
        },
      },
      xAxis: {
        type: 'category',
        data: buckets.map((b) => `${b.rating}★`),
        axisLine: { lineStyle: { color: chartColors.border } },
        axisLabel: { color: chartColors.textPrimary, fontSize: 12, fontWeight: 700 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: chartColors.borderSubtle, type: 'dashed' } },
        axisLabel: { color: chartColors.textSecondary, fontSize: 11 },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 28,
          data: buckets.map((b) => b.count),
          itemStyle: {
            color: chartColors.accentRating,
            borderRadius: [5, 5, 0, 0],
          },
        },
      ],
    };
  }, [stats, chartColors, sharedTooltipStyle, t]);

  // Group recent watch history by calendar date (clean diary view, zero orphan cells)
  const groupedHistory = useMemo(() => {
    const map = new Map<string, { label: string; items: WatchHistoryItem[] }>();
    const timeFormatter = new Intl.DateTimeFormat(lang, { hour: '2-digit', minute: '2-digit' });

    history.forEach((item) => {
      const dateKey = item.watchedAt.slice(0, 10);
      const existing = map.get(dateKey);
      if (existing) {
        existing.items.push(item);
      } else {
        map.set(dateKey, { label: formatShortDate(item.watchedAt), items: [item] });
      }
    });

    return {
      groups: Array.from(map.entries()).map(([key, g]) => ({ key, ...g })),
      formatTime: (iso: string) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? '' : timeFormatter.format(d);
      },
    };
  }, [history, lang, formatShortDate]);

  const hasRatings = (stats?.ratedCount ?? 0) > 0;

  const kpiItems = [
    {
      label: t('kpiWatchedEps'),
      value: (stats?.totalWatchedEpisodes ?? 0).toLocaleString(lang),
      sub: `${stats?.seriesCount ?? 0} ${t('mediaTv').toLowerCase()} · ${stats?.moviesCount ?? 0} ${t('mediaMovie').toLowerCase()}`,
      icon: Tv,
      fg: 'var(--status-watching-fg)',
      bg: 'var(--status-watching-bg)',
    },
    {
      label: t('kpiWatchTime'),
      value: formatDuration(stats?.totalWatchedMinutes ?? 0),
      sub: `${(stats?.totalWatchedMinutes ?? 0).toLocaleString(lang)} ${t('tooltipMinutes')}`,
      icon: Clock,
      fg: 'var(--status-plan-fg)',
      bg: 'var(--status-plan-bg)',
    },
    {
      label: t('statsAvgRating'),
      value: stats?.ratedCount ? `${stats.averageRating.toFixed(1)} / 5` : '—',
      sub: `${stats?.ratedCount ?? 0} ${t('statsRatedTitles')}`,
      icon: Star,
      fg: 'var(--accent-rating)',
      bg: 'var(--accent-rating-soft)',
    },
    {
      label: t('kpiStreak'),
      value: formatDays(stats?.currentStreakDays ?? 0),
      sub: `${t('statsBestStreak')}: ${formatDays(stats?.longestStreakDays ?? 0)}`,
      icon: Flame,
      fg: 'var(--accent-streak)',
      bg: 'var(--accent-streak-soft)',
    },
  ];

  return (
    <Box sx={{ pt: { xs: 2, md: 2.75 }, pb: { xs: 5, md: 6 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="xl" sx={{ px: { xs: 1.75, sm: 3 } }}>
        {/* Header + Granularity Selector */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          sx={{ alignItems: { xs: 'flex-start', md: 'flex-end' }, justifyContent: 'space-between', mb: { xs: 2, md: 2.5 } }}
        >
          <Box>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <BarChart3 size={20} style={{ color: 'var(--brand-primary-text)' }} />
              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: { xs: '1.45rem', md: '1.85rem' },
                  letterSpacing: '-0.025em',
                  color: 'var(--text-primary)',
                }}
              >
                {t('statsTitle')}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.4, fontSize: '0.86rem' }}>
              {t('statsSubtitle')}
            </Typography>
          </Box>

          {/* Range Granularity Pills */}
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontWeight: 600 }}>
              {t('statsPeriodLabel')}:
            </Typography>
            <Box
              sx={{
                display: 'inline-flex',
                p: '3px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--surface-card)',
                border: '1px solid var(--border-structural)',
              }}
            >
              {(
                [
                  { id: '30d', label: t('period30d') },
                  { id: '90d', label: t('period90d') },
                  { id: '1y', label: t('period1y') },
                  { id: 'all', label: t('periodAll') },
                ] as const
              ).map((item) => {
                const active = range === item.id;
                return (
                  <Box
                    key={item.id}
                    component="button"
                    type="button"
                    aria-pressed={active}
                    onClick={() => setRange(item.id)}
                    sx={{
                      border: active ? '1px solid var(--brand-primary-border)' : '1px solid transparent',
                      cursor: 'pointer',
                      px: 1.25,
                      py: 0.48,
                      borderRadius: '6px',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: active ? 'var(--brand-primary-soft)' : 'transparent',
                      color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                      transition: 'all var(--duration-fast) var(--ease-standard)',
                      '&:hover': {
                        color: active ? 'var(--brand-primary-text)' : 'var(--text-primary)',
                      },
                    }}
                  >
                    {item.label}
                  </Box>
                );
              })}
            </Box>
          </Stack>
        </Stack>

        {/* Unified Dual-Cue Metric Ribbon (consistent with Dashboard) */}
        <Box
          className="dual-cue-card"
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
            mb: 2.5,
            overflow: 'hidden',
          }}
        >
          {loading
            ? [1, 2, 3, 4].map((n) => (
                <Box
                  key={n}
                  sx={{
                    px: 2.25,
                    py: 1.65,
                    borderRight: { xs: n % 2 === 1 ? '1px solid var(--border-subtle)' : 'none', md: n < 4 ? '1px solid var(--border-subtle)' : 'none' },
                    borderBottom: { xs: n <= 2 ? '1px solid var(--border-subtle)' : 'none', md: 'none' },
                  }}
                >
                  <Skeleton width="50%" height={15} />
                  <Skeleton width="38%" height={26} sx={{ mt: 0.5 }} />
                </Box>
              ))
            : kpiItems.map((card, idx) => {
                const Icon = card.icon;
                return (
                  <Box
                    key={card.label}
                    sx={{
                      px: { xs: 1.5, sm: 2.25 },
                      py: { xs: 1.4, sm: 1.65 },
                      display: 'flex',
                      alignItems: 'center',
                      gap: { xs: 1.15, sm: 1.45 },
                      minWidth: 0,
                      borderRight: {
                        xs: idx % 2 === 0 ? '1px solid var(--border-subtle)' : 'none',
                        md: idx < 3 ? '1px solid var(--border-subtle)' : 'none',
                      },
                      borderBottom: {
                        xs: idx < 2 ? '1px solid var(--border-subtle)' : 'none',
                        md: 'none',
                      },
                    }}
                  >
                    <Box
                      sx={{
                        width: { xs: 30, sm: 34 },
                        height: { xs: 30, sm: 34 },
                        borderRadius: 'var(--radius-sm)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: card.bg,
                        color: card.fg,
                        flexShrink: 0,
                      }}
                    >
                      <Icon size={16} strokeWidth={2} />
                    </Box>

                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="caption" noWrap sx={{ color: 'var(--text-secondary)', fontWeight: 600, display: 'block', fontSize: '0.74rem' }}>
                        {card.label}
                      </Typography>
                      <Stack direction="row" spacing={0.8} sx={{ alignItems: 'baseline', mt: 0.2, flexWrap: 'wrap' }}>
                        <Typography
                          variant="h5"
                          className="tabular-nums"
                          sx={{
                            fontFamily: 'var(--font-display)',
                            fontWeight: 700,
                            fontSize: { xs: '1.15rem', sm: '1.35rem' },
                            lineHeight: 1.15,
                            color: 'var(--text-primary)',
                          }}
                        >
                          {card.value}
                        </Typography>
                        <Typography
                          variant="caption"
                          className="tabular-nums"
                          noWrap
                          sx={{ color: 'var(--text-muted)', fontSize: '0.7rem', display: { xs: 'none', sm: 'inline' } }}
                        >
                          {card.sub}
                        </Typography>
                      </Stack>
                    </Box>
                  </Box>
                );
              })}
        </Box>

        {/* Excluded-from-timeline transparency banner */}
        {!loading && (stats?.excludedFromTimelineCount ?? 0) > 0 && (
          <Box
            className="dual-cue-subblock"
            sx={{ px: 2, py: 1.1, mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              <Box component="strong" sx={{ color: 'var(--accent-rating)' }}>
                {stats!.excludedFromTimelineCount}
              </Box>{' '}
              {t('statsExcludedNotice')}
            </Typography>
          </Box>
        )}

        {/* SMALL MULTIPLES ROW 1: Daily Episodes vs Daily Minutes */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 2.25,
            mb: 2.25,
          }}
        >
          <Box className="dual-cue-card" sx={{ p: { xs: 2, sm: 2.25 } }}>
            <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {t('chartEpisodesTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.25 }}>
              {t('chartEpisodesSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : filteredActivity.length === 0 ? (
              <Box sx={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('chartNoActivity')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={episodesOption} height={240} />
            )}
          </Box>

          <Box className="dual-cue-card" sx={{ p: { xs: 2, sm: 2.25 } }}>
            <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {t('chartMinutesTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.25 }}>
              {t('chartMinutesSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : filteredActivity.length === 0 ? (
              <Box sx={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('chartNoActivity')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={minutesOption} height={240} />
            )}
          </Box>
        </Box>

        {/* SMALL MULTIPLES ROW 2: Status Donut + Top Genres + Rating Distribution */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1.25fr 1fr' },
            gap: 2.25,
            mb: 2.5,
          }}
        >
          <Box className="dual-cue-card" sx={{ p: { xs: 2, sm: 2.25 } }}>
            <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {t('chartStatusTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.25 }}>
              {t('chartStatusSub')}
            </Typography>
            {loading ? <Skeleton variant="rounded" height={240} /> : <EChartBox option={statusOption} height={240} />}
          </Box>

          <Box className="dual-cue-card" sx={{ p: { xs: 2, sm: 2.25 } }}>
            <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {t('chartGenresTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.25 }}>
              {t('chartGenresSub')}
            </Typography>
            {loading ? <Skeleton variant="rounded" height={240} /> : <EChartBox option={genresOption} height={240} />}
          </Box>

          <Box className="dual-cue-card" sx={{ p: { xs: 2, sm: 2.25 } }}>
            <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)' }}>
              {t('chartRatingsTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.25 }}>
              {t('chartRatingsSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={240} />
            ) : !hasRatings ? (
              <Box
                sx={{
                  height: 240,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 1.25,
                  p: 3,
                  textAlign: 'center',
                }}
              >
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'var(--accent-rating-soft)',
                    color: 'var(--accent-rating)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Star size={18} />
                </Box>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)', maxWidth: 260, fontSize: '0.84rem' }}>
                  {t('chartNoRatings')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={ratingsOption} height={240} />
            )}
          </Box>
        </Box>

        {/* RECENT WATCH HISTORY — Editorial Date-Grouped Diary (Zero Orphan Grid Cells) */}
        <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
          <Stack
            direction="row"
            spacing={1.1}
            sx={{
              alignItems: 'center',
              justifyContent: 'space-between',
              px: { xs: 2, sm: 2.5 },
              py: 1.75,
              borderBottom: '1px solid var(--border-subtle)',
            }}
          >
            <Stack direction="row" spacing={1.1} sx={{ alignItems: 'center' }}>
              <History size={17} style={{ color: 'var(--brand-primary-text)' }} />
              <Box>
                <Typography variant="subtitle1" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--text-primary)', lineHeight: 1.2 }}>
                  {t('historyTitle')}
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                  {t('historySubtitle')}
                </Typography>
              </Box>
            </Stack>

            {!loading && history.length > 0 && (
              <Box
                className="tabular-nums"
                sx={{
                  px: 1,
                  py: 0.25,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  backgroundColor: 'var(--surface-subblock)',
                  color: 'var(--text-secondary)',
                }}
              >
                {history.length} {t('tooltipEpisodes')}
              </Box>
            )}
          </Stack>

          <Box sx={{ p: { xs: 1.5, sm: 2.25 } }}>
            {loading ? (
              <Stack spacing={1.25}>
                {[1, 2, 3, 4].map((n) => (
                  <Skeleton key={n} variant="rounded" height={54} />
                ))}
              </Stack>
            ) : history.length === 0 ? (
              <Box sx={{ py: 5, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('historyEmpty')}
                </Typography>
              </Box>
            ) : (
              <Stack spacing={2.5}>
                {groupedHistory.groups.map((group) => (
                  <Box key={group.key}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        px: 1,
                        pb: 0.85,
                        borderBottom: '1px solid var(--border-subtle)',
                      }}
                    >
                      <Typography
                        variant="caption"
                        className="tabular-nums"
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.72rem',
                          textTransform: 'uppercase',
                          letterSpacing: '0.07em',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {group.label}
                      </Typography>
                      <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', fontWeight: 600 }}>
                        {group.items.length} {t('tooltipEpisodes')}
                      </Typography>
                    </Stack>

                    <Stack sx={{ mt: 0.5 }}>
                      {group.items.map((item, idx) => (
                        <Box
                          key={`${item.episodeId}-${item.watchedAt}`}
                          component={Link}
                          to={`/shows/${item.showId}`}
                          sx={{
                            textDecoration: 'none',
                            px: 1,
                            py: 0.9,
                            borderRadius: 'var(--radius-sm)',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.5,
                            borderBottom:
                              idx < group.items.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                            transition: 'background-color var(--duration-fast) var(--ease-standard)',
                            '&:hover': {
                              backgroundColor: 'var(--surface-subblock)',
                            },
                          }}
                        >
                          {/* Strict 16:9 Still */}
                          <Box
                            sx={{
                              width: { xs: 68, sm: 78 },
                              aspectRatio: '16 / 9',
                              borderRadius: 'var(--radius-xs)',
                              overflow: 'hidden',
                              flexShrink: 0,
                              backgroundColor: 'var(--surface-subblock)',
                              border: '1px solid var(--border-subtle)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            {item.stillPath && item.stillPath !== 'Unknown' ? (
                              <img
                                src={
                                  item.stillPath.startsWith('http')
                                    ? item.stillPath
                                    : `https://image.tmdb.org/t/p/w300${item.stillPath}`
                                }
                                alt={item.title}
                                loading="lazy"
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                            ) : (
                              <Play size={14} style={{ color: 'var(--text-muted)' }} />
                            )}
                          </Box>

                          <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'baseline', flexWrap: 'wrap' }}>
                              <Typography variant="body2" noWrap sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                                {item.showName}
                              </Typography>
                              <Typography
                                variant="caption"
                                className="tabular-nums"
                                sx={{ fontWeight: 700, color: 'var(--brand-secondary)', fontSize: '0.73rem' }}
                              >
                                {formatEpisodeCode(item.seasonNumber, item.episodeNumber)}
                              </Typography>
                            </Stack>
                            <Typography variant="caption" noWrap sx={{ display: 'block', color: 'var(--text-secondary)', mt: 0.15 }}>
                              {item.title}
                            </Typography>
                          </Box>

                          <Typography
                            variant="caption"
                            className="tabular-nums"
                            sx={{ color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 500, flexShrink: 0 }}
                          >
                            {groupedHistory.formatTime(item.watchedAt)}
                          </Typography>
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
          </Box>
        </Box>
      </Container>
    </Box>
  );
}
