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
  const { t, lang, translateStatus, translateGenre, formatDuration, formatDays, formatShortDate, formatDateTime } =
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
    textPrimary: readCssToken('--text-primary', '#f1f5f9'),
    textSecondary: readCssToken('--text-secondary', '#94a3b8'),
    textMuted: readCssToken('--text-muted', '#64748b'),
    cardBg: readCssToken('--surface-card', '#141d31'),
    subblockBg: readCssToken('--surface-subblock', '#1f2b46'),
    border: readCssToken('--border-structural', '#2c3c60'),
    borderSubtle: readCssToken('--border-subtle', 'rgba(148,179,255,0.14)'),
    brandPrimary: readCssToken('--brand-primary', '#e11d48'),
    brandSecondary: readCssToken('--brand-secondary', '#22d3ee'),
    accentRating: readCssToken('--accent-rating', '#fbbf24'),
    watching: readCssToken('--status-watching-fg', '#22d3ee'),
    plan: readCssToken('--status-plan-fg', '#818cf8'),
    completed: readCssToken('--status-completed-fg', '#10b981'),
    paused: readCssToken('--status-paused-fg', '#f59e0b'),
    dropped: readCssToken('--status-dropped-fg', '#fb7185'),
  });

  const [chartColors, setChartColors] = useState(readThemeColors);

  // Sync chart palette right after DOM data-theme/data-palette updates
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
      extraCssText: 'border-radius: 10px; box-shadow: 0 10px 26px rgba(0,0,0,0.35); font-variant-numeric: tabular-nums;',
    }),
    [chartColors],
  );

  // Small Multiple 1: Episodes per Day (Bar)
  const episodesOption = useMemo<EChartsCoreOption>(() => {
    const labels = filteredActivity.map((d) => formatShortDate(d.date));
    const values = filteredActivity.map((d) => d.episodes);
    const showSlider = labels.length > 14;

    return {
      animationDuration: 450,
      grid: { top: 18, right: 16, bottom: showSlider ? 52 : 28, left: 42 },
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
                height: 18,
                bottom: 8,
                borderColor: chartColors.border,
                fillerColor: `${chartColors.brandSecondary}33`,
                textStyle: { color: chartColors.textMuted, fontSize: 10 },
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
          barMaxWidth: 28,
          itemStyle: {
            color: chartColors.brandSecondary,
            borderRadius: [6, 6, 0, 0],
          },
        },
      ],
    };
  }, [filteredActivity, chartColors, sharedTooltipStyle, formatShortDate, t]);

  // Small Multiple 2: Minutes Watched per Day (Area Line — separate scale!)
  const minutesOption = useMemo<EChartsCoreOption>(() => {
    const labels = filteredActivity.map((d) => formatShortDate(d.date));
    const values = filteredActivity.map((d) => d.minutes);
    const showSlider = labels.length > 14;

    return {
      animationDuration: 450,
      grid: { top: 18, right: 16, bottom: showSlider ? 52 : 28, left: 48 },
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
                height: 18,
                bottom: 8,
                borderColor: chartColors.border,
                fillerColor: `${chartColors.brandPrimary}33`,
                textStyle: { color: chartColors.textMuted, fontSize: 10 },
                zoomOnMouseWheel: false,
                moveOnMouseWheel: false,
              },
            ],
          }
        : {}),
      series: [
        {
          type: 'line',
          smooth: 0.35,
          symbolSize: 7,
          data: values,
          lineStyle: { color: chartColors.brandPrimary, width: 2.5 },
          itemStyle: { color: chartColors.brandPrimary },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${chartColors.brandPrimary}55` },
                { offset: 1, color: `${chartColors.brandPrimary}05` },
              ],
            },
          },
        },
      ],
    };
  }, [filteredActivity, chartColors, sharedTooltipStyle, formatShortDate, formatDuration, t]);

  // Small Multiple 3: Status Breakdown (Donut with exact 5 semantic colors)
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

    return {
      animationDuration: 450,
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
          radius: ['52%', '76%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 6,
            borderColor: chartColors.cardBg,
            borderWidth: 2,
          },
          label: { show: false },
          data: items,
        },
      ],
    };
  }, [stats, chartColors, sharedTooltipStyle, translateStatus, t]);

  // Small Multiple 4: Top Genres (Horizontal Bar — Storytelling with Data Highlight & Dim)
  const genresOption = useMemo<EChartsCoreOption>(() => {
    const list = [...(stats?.genreBreakdown ?? [])].slice(0, 7).reverse();
    const maxVal = list.reduce((m, x) => Math.max(m, x.count), 0);

    return {
      animationDuration: 450,
      grid: { top: 8, right: 26, bottom: 16, left: 108 },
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
          barMaxWidth: 18,
          data: list.map((g) => ({
            value: g.count,
            itemStyle: {
              color: g.count === maxVal ? chartColors.brandPrimary : `${chartColors.brandSecondary}b8`,
              borderRadius: [0, 6, 6, 0],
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
      animationDuration: 450,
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
          barMaxWidth: 30,
          data: buckets.map((b) => b.count),
          itemStyle: {
            color: chartColors.accentRating,
            borderRadius: [6, 6, 0, 0],
          },
        },
      ],
    };
  }, [stats, chartColors, sharedTooltipStyle, t]);

  const hasRatings = (stats?.ratedCount ?? 0) > 0;

  return (
    <Box sx={{ py: { xs: 3, md: 4 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="xl">
        {/* Header + Granularity Selector */}
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { xs: 'flex-start', md: 'flex-end' }, justifyContent: "space-between", mb: 3 }}
        >
          <Box>
            <Stack direction="row" spacing={1.25} sx={{ alignItems: "center" }}>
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
                  border: '1px solid var(--brand-secondary-border)',
                }}
              >
                <BarChart3 size={20} />
              </Box>
              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: { xs: '1.6rem', md: '1.95rem' },
                  color: 'var(--text-primary)',
                }}
              >
                {t('statsTitle')}
              </Typography>
            </Stack>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.75 }}>
              {t('statsSubtitle')}
            </Typography>
          </Box>

          {/* Range Granularity Pills (Zero Mouse-Wheel Scroll Hijack) */}
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', fontWeight: 700 }}>
              {t('statsPeriodLabel')}:
            </Typography>
            <Box
              sx={{
                display: 'inline-flex',
                p: '3px',
                borderRadius: 'var(--radius-pill)',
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
                    onClick={() => setRange(item.id)}
                    sx={{
                      border: 'none',
                      cursor: 'pointer',
                      px: 1.4,
                      py: 0.55,
                      borderRadius: 'var(--radius-pill)',
                      fontFamily: 'var(--font-sans)',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      backgroundColor: active ? 'var(--brand-secondary)' : 'transparent',
                      color: active ? 'var(--brand-secondary-fg)' : 'var(--text-secondary)',
                      transition: 'all 0.16s ease',
                      '&:hover': {
                        color: active ? 'var(--brand-secondary-fg)' : 'var(--text-primary)',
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

        {/* Top 4 KPI Cards */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
            gap: 2,
            mb: 3,
          }}
        >
          {loading
            ? [1, 2, 3, 4].map((n) => (
                <Box key={n} className="dual-cue-card" sx={{ p: 2.25 }}>
                  <Skeleton width="45%" height={18} />
                  <Skeleton width="40%" height={36} sx={{ mt: 0.75 }} />
                </Box>
              ))
            : [
                {
                  label: t('kpiWatchedEps'),
                  value: (stats?.totalWatchedEpisodes ?? 0).toLocaleString(lang),
                  sub: `${stats?.seriesCount ?? 0} ${t('mediaTv').toLowerCase()} · ${stats?.moviesCount ?? 0} ${t('mediaMovie').toLowerCase()}`,
                  icon: Tv,
                  fg: 'var(--status-watching-fg)',
                  bg: 'var(--status-watching-bg)',
                  border: 'var(--status-watching-border)',
                },
                {
                  label: t('kpiWatchTime'),
                  value: formatDuration(stats?.totalWatchedMinutes ?? 0),
                  sub: `${(stats?.totalWatchedMinutes ?? 0).toLocaleString(lang)} ${t('tooltipMinutes')}`,
                  icon: Clock,
                  fg: 'var(--status-plan-fg)',
                  bg: 'var(--status-plan-bg)',
                  border: 'var(--status-plan-border)',
                },
                {
                  label: t('statsAvgRating'),
                  value: stats?.ratedCount ? `${stats.averageRating.toFixed(1)} / 5` : '—',
                  sub: `${stats?.ratedCount ?? 0} ${t('statsRatedTitles')}`,
                  icon: Star,
                  fg: 'var(--accent-rating)',
                  bg: 'var(--accent-rating-soft)',
                  border: 'var(--border-structural)',
                },
                {
                  label: t('kpiStreak'),
                  value: formatDays(stats?.currentStreakDays ?? 0),
                  sub: `${t('statsBestStreak')}: ${formatDays(stats?.longestStreakDays ?? 0)}`,
                  icon: Flame,
                  fg: 'var(--accent-streak)',
                  bg: 'var(--accent-streak-soft)',
                  border: 'var(--border-structural)',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <Box key={card.label} className="dual-cue-card" sx={{ p: 2.25 }}>
                    <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
                      <Typography variant="caption" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                        {card.label}
                      </Typography>
                      <Box
                        sx={{
                          width: 30,
                          height: 30,
                          borderRadius: 'var(--radius-sm)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: card.bg,
                          color: card.fg,
                          border: `1px solid ${card.border}`,
                        }}
                      >
                        <Icon size={15} />
                      </Box>
                    </Stack>
                    <Typography
                      variant="h4"
                      className="tabular-nums"
                      sx={{
                        mt: 1,
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: { xs: '1.45rem', sm: '1.7rem' },
                        color: 'var(--text-primary)',
                      }}
                    >
                      {card.value}
                    </Typography>
                    <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-muted)', display: 'block', mt: 0.4 }}>
                      {card.sub}
                    </Typography>
                  </Box>
                );
              })}
        </Box>

        {/* Excluded-from-timeline transparency banner */}
        {!loading && (stats?.excludedFromTimelineCount ?? 0) > 0 && (
          <Box
            className="dual-cue-subblock"
            sx={{ px: 2, py: 1.25, mb: 2.5, display: 'flex', alignItems: 'center', gap: 1 }}
          >
            <Typography variant="caption" className="tabular-nums" sx={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
              <Box component="strong" sx={{ color: 'var(--accent-rating)' }}>
                {stats!.excludedFromTimelineCount}
              </Box>{' '}
              {t('statsExcludedNotice')}
            </Typography>
          </Box>
        )}

        {/* SMALL MULTIPLES ROW 1: Daily Episodes vs Daily Minutes (Separate Scales) */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' },
            gap: 2.5,
            mb: 2.5,
          }}
        >
          <Box className="dual-cue-card" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('chartEpisodesTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.5 }}>
              {t('chartEpisodesSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={250} />
            ) : filteredActivity.length === 0 ? (
              <Box
                className="dual-cue-subblock"
                sx={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}
              >
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('chartNoActivity')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={episodesOption} height={250} />
            )}
          </Box>

          <Box className="dual-cue-card" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('chartMinutesTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.5 }}>
              {t('chartMinutesSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={250} />
            ) : filteredActivity.length === 0 ? (
              <Box
                className="dual-cue-subblock"
                sx={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}
              >
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('chartNoActivity')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={minutesOption} height={250} />
            )}
          </Box>
        </Box>

        {/* SMALL MULTIPLES ROW 2: Status Donut + Top Genres + Rating Distribution */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', lg: '1fr 1.25fr 1fr' },
            gap: 2.5,
            mb: 3,
          }}
        >
          <Box className="dual-cue-card" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('chartStatusTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.5 }}>
              {t('chartStatusSub')}
            </Typography>
            {loading ? <Skeleton variant="rounded" height={250} /> : <EChartBox option={statusOption} height={250} />}
          </Box>

          <Box className="dual-cue-card" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('chartGenresTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.5 }}>
              {t('chartGenresSub')}
            </Typography>
            {loading ? <Skeleton variant="rounded" height={250} /> : <EChartBox option={genresOption} height={250} />}
          </Box>

          <Box className="dual-cue-card" sx={{ p: 2.5 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
              {t('chartRatingsTitle')}
            </Typography>
            <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mb: 1.5 }}>
              {t('chartRatingsSub')}
            </Typography>
            {loading ? (
              <Skeleton variant="rounded" height={250} />
            ) : !hasRatings ? (
              <Box
                className="dual-cue-subblock"
                sx={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, textAlign: 'center' }}
              >
                <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                  {t('chartNoRatings')}
                </Typography>
              </Box>
            ) : (
              <EChartBox option={ratingsOption} height={250} />
            )}
          </Box>
        </Box>

        {/* RECENT WATCH HISTORY */}
        <Box className="dual-cue-card" sx={{ p: 2.5 }}>
          <Stack direction="row" spacing={1.25} sx={{ alignItems: "center", mb: 2 }}>
            <Box
              sx={{
                width: 32,
                height: 32,
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--brand-primary-soft)',
                color: 'var(--brand-primary-text)',
                border: '1px solid var(--brand-primary-border)',
              }}
            >
              <History size={16} />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                {t('historyTitle')}
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--text-muted)' }}>
                {t('historySubtitle')}
              </Typography>
            </Box>
          </Stack>

          {loading ? (
            <Stack spacing={1.25}>
              {[1, 2, 3, 4].map((n) => (
                <Skeleton key={n} variant="rounded" height={64} />
              ))}
            </Stack>
          ) : history.length === 0 ? (
            <Box className="dual-cue-subblock" sx={{ p: 4, textAlign: 'center' }}>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
                {t('historyEmpty')}
              </Typography>
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: '1fr 1fr', xl: 'repeat(3, 1fr)' },
                gap: 1.25,
              }}
            >
              {history.map((item) => (
                <Box
                  key={`${item.episodeId}-${item.watchedAt}`}
                  component={Link}
                  to={`/shows/${item.showId}`}
                  className="dual-cue-subblock"
                  sx={{
                    textDecoration: 'none',
                    p: 1.25,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1.5,
                    transition: 'border-color 0.16s ease, background-color 0.16s ease',
                    '&:hover': {
                      borderColor: 'var(--border-strong)',
                      backgroundColor: 'var(--surface-subblock-hover)',
                    },
                  }}
                >
                  {/* Strict 16:9 Still */}
                  <Box
                    sx={{
                      width: 84,
                      aspectRatio: '16 / 9',
                      borderRadius: 'var(--radius-xs)',
                      overflow: 'hidden',
                      flexShrink: 0,
                      backgroundColor: 'var(--surface-card)',
                      border: '1px solid var(--border-structural)',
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
                      <Play size={16} style={{ color: 'var(--text-muted)' }} />
                    )}
                  </Box>

                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Typography variant="body2" noWrap sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                      {item.showName}
                    </Typography>
                    <Typography variant="caption" noWrap sx={{ display: 'block', color: 'var(--text-secondary)' }}>
                      <Box
                        component="span"
                        className="tabular-nums"
                        sx={{ fontWeight: 700, color: 'var(--brand-secondary)', mr: 0.75 }}
                      >
                        {formatEpisodeCode(item.seasonNumber, item.episodeNumber)}
                      </Box>
                      {item.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      className="tabular-nums"
                      sx={{ color: 'var(--text-muted)', fontSize: '0.69rem' }}
                    >
                      {formatDateTime(item.watchedAt)}
                    </Typography>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      </Container>
    </Box>
  );
}
