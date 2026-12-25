import { Box, Skeleton, Stack, Typography } from '@mui/material';
import { CheckCircle2, Clock, Flame, Play, Tv } from 'lucide-react';
import type { DashboardSummary, UserShowStatus } from '../../../lib/types/shows';
import { useI18n } from '../../../app/i18n/i18nContext';

interface DashboardKpiStripProps {
  summary?: DashboardSummary;
  loading: boolean;
  activeStatus: UserShowStatus | 'All';
  onSelectStatus: (status: UserShowStatus | 'All') => void;
}

export default function DashboardKpiStrip({
  summary,
  loading,
  activeStatus,
  onSelectStatus,
}: DashboardKpiStripProps) {
  const { t, lang, formatDuration, formatDays } = useI18n();

  if (loading) {
    return (
      <Box
        className="dual-cue-card"
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          mb: { xs: 2, md: 2.5 },
          overflow: 'hidden',
        }}
      >
        {[1, 2, 3, 4].map((n) => (
          <Box
            key={n}
            sx={{
              px: { xs: 1.75, sm: 2.25 },
              py: 1.5,
              borderRight: { xs: n % 2 === 1 ? '1px solid var(--border-subtle)' : 'none', md: n < 4 ? '1px solid var(--border-subtle)' : 'none' },
              borderBottom: { xs: n <= 2 ? '1px solid var(--border-subtle)' : 'none', md: 'none' },
            }}
          >
            <Skeleton width="52%" height={15} />
            <Skeleton width="38%" height={26} sx={{ mt: 0.5 }} />
          </Box>
        ))}
      </Box>
    );
  }

  const hasStreak = (summary?.currentStreakDays ?? 0) > 0;

  const items = [
    {
      id: 'watching',
      label: t('kpiWatching'),
      value: String(summary?.watchingCount ?? 0),
      sub: `${summary?.planToWatchCount ?? 0} ${t('statusPlanToWatch').toLowerCase()}`,
      icon: Play,
      fg: 'var(--status-watching-fg)',
      bg: 'var(--status-watching-bg)',
      clickableStatus: 'Watching' as UserShowStatus,
    },
    {
      id: 'completed',
      label: t('kpiCompleted'),
      value: String(summary?.completedCount ?? 0),
      sub: `${summary?.totalTracked ?? 0} ${t('resultsTitles')}`,
      icon: CheckCircle2,
      fg: 'var(--status-completed-fg)',
      bg: 'var(--status-completed-bg)',
      clickableStatus: 'Completed' as UserShowStatus,
    },
    {
      id: 'episodes',
      label: t('kpiWatchedEps'),
      value: (summary?.totalWatchedEpisodes ?? 0).toLocaleString(lang),
      sub: `${summary?.seriesCount ?? 0} ${t('mediaTv').toLowerCase()} · ${summary?.moviesCount ?? 0} ${t('mediaMovie').toLowerCase()}`,
      icon: Tv,
      fg: 'var(--status-plan-fg)',
      bg: 'var(--status-plan-bg)',
      clickableStatus: null,
    },
    {
      id: 'time-streak',
      label: hasStreak ? t('kpiStreak') : t('kpiWatchTime'),
      value: hasStreak
        ? formatDays(summary?.currentStreakDays ?? 0)
        : formatDuration(summary?.totalWatchedMinutes ?? 0),
      sub: hasStreak
        ? `${t('kpiWatchTime')}: ${formatDuration(summary?.totalWatchedMinutes ?? 0)}`
        : `${t('kpiStreak')}: ${formatDays(0)}`,
      icon: hasStreak ? Flame : Clock,
      fg: 'var(--accent-streak)',
      bg: 'var(--accent-streak-soft)',
      clickableStatus: null,
    },
  ];

  return (
    <Box
      className="dual-cue-card"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(4, minmax(0, 1fr))' },
        mb: { xs: 2, md: 2.5 },
        overflow: 'hidden',
      }}
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const isSelected = item.clickableStatus !== null && activeStatus === item.clickableStatus;
        const isClickable = item.clickableStatus !== null;

        const cellSx = {
          position: 'relative',
          width: '100%',
          textAlign: 'left',
          border: 'none',
          fontFamily: 'inherit',
          px: { xs: 1.5, sm: 2.25 },
          py: { xs: 1.35, sm: 1.55 },
          backgroundColor: isSelected ? item.bg : 'transparent',
          cursor: isClickable ? 'pointer' : 'default',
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
          transition: 'background-color var(--duration-fast) var(--ease-standard)',
          ...(isClickable
            ? {
                '&:hover': {
                  backgroundColor: isSelected ? item.bg : 'var(--surface-card-hover)',
                },
              }
            : {}),
          '&::after': isSelected
            ? {
                content: '""',
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: 2,
                backgroundColor: item.fg,
              }
            : undefined,
        } as const;

        const content = (
          <>
            <Box
              sx={{
                width: { xs: 30, sm: 34 },
                height: { xs: 30, sm: 34 },
                borderRadius: 'var(--radius-sm)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: item.bg,
                color: item.fg,
                flexShrink: 0,
              }}
            >
              <Icon size={16} strokeWidth={2} />
            </Box>

            <Box sx={{ minWidth: 0, flexGrow: 1 }}>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'baseline', justifyContent: 'space-between' }}>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{
                    color: isSelected ? item.fg : 'var(--text-secondary)',
                    fontWeight: 600,
                    fontSize: { xs: '0.7rem', sm: '0.74rem' },
                    lineHeight: 1.2,
                  }}
                >
                  {item.label}
                </Typography>
              </Stack>

              <Stack
                direction="row"
                spacing={0.85}
                sx={{ alignItems: 'baseline', mt: 0.25, flexWrap: 'wrap', rowGap: 0 }}
              >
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
                  {item.value}
                </Typography>

                <Typography
                  variant="caption"
                  className="tabular-nums"
                  noWrap
                  sx={{
                    color: 'var(--text-muted)',
                    fontSize: '0.7rem',
                    fontWeight: 500,
                    display: { xs: 'none', sm: 'inline' },
                  }}
                >
                  {item.sub}
                </Typography>
              </Stack>
            </Box>
          </>
        );

        if (isClickable) {
          return (
            <Box
              key={item.id}
              component="button"
              type="button"
              aria-pressed={isSelected}
              onClick={() => onSelectStatus(isSelected ? 'All' : item.clickableStatus!)}
              sx={cellSx}
            >
              {content}
            </Box>
          );
        }

        return (
          <Box key={item.id} sx={cellSx}>
            {content}
          </Box>
        );
      })}
    </Box>
  );
}
