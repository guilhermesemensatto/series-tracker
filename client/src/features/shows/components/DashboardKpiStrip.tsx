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
  const { t, formatDuration, formatDays } = useI18n();

  if (loading) {
    return (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3,
        }}
      >
        {[1, 2, 3, 4].map((n) => (
          <Box key={n} className="dual-cue-card" sx={{ p: 2 }}>
            <Skeleton width="45%" height={18} />
            <Skeleton width="35%" height={34} sx={{ mt: 0.75 }} />
          </Box>
        ))}
      </Box>
    );
  }

  const cards = [
    {
      id: 'watching',
      label: t('kpiWatching'),
      value: String(summary?.watchingCount ?? 0),
      sub: `${summary?.totalTracked ?? 0} ${t('resultsTitles')}`,
      icon: Play,
      fg: 'var(--status-watching-fg)',
      bg: 'var(--status-watching-bg)',
      border: 'var(--status-watching-border)',
      clickableStatus: 'Watching' as UserShowStatus,
    },
    {
      id: 'episodes',
      label: t('kpiWatchedEps'),
      value: (summary?.totalWatchedEpisodes ?? 0).toLocaleString(),
      sub: `${t('kpiWatchTime')}: ${formatDuration(summary?.totalWatchedMinutes ?? 0)}`,
      icon: Tv,
      fg: 'var(--status-plan-fg)',
      bg: 'var(--status-plan-bg)',
      border: 'var(--status-plan-border)',
      clickableStatus: null,
    },
    {
      id: 'completed',
      label: t('kpiCompleted'),
      value: String(summary?.completedCount ?? 0),
      sub: `${summary?.planToWatchCount ?? 0} ${t('statusPlanToWatch').toLowerCase()}`,
      icon: CheckCircle2,
      fg: 'var(--status-completed-fg)',
      bg: 'var(--status-completed-bg)',
      border: 'var(--status-completed-border)',
      clickableStatus: 'Completed' as UserShowStatus,
    },
    {
      id: 'time-streak',
      label: (summary?.currentStreakDays ?? 0) > 0 ? t('kpiStreak') : t('kpiWatchTime'),
      value:
        (summary?.currentStreakDays ?? 0) > 0
          ? formatDays(summary?.currentStreakDays ?? 0)
          : formatDuration(summary?.totalWatchedMinutes ?? 0),
      sub: `${summary?.seriesCount ?? 0} ${t('mediaTv').toLowerCase()} · ${summary?.moviesCount ?? 0} ${t('mediaMovie').toLowerCase()}`,
      icon: (summary?.currentStreakDays ?? 0) > 0 ? Flame : Clock,
      fg: 'var(--accent-streak)',
      bg: 'var(--accent-streak-soft)',
      border: 'var(--border-structural)',
      clickableStatus: null,
    },
  ];

  return (
    <Box
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' },
        gap: 2,
        mb: 3,
      }}
    >
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = card.clickableStatus !== null && activeStatus === card.clickableStatus;

        return (
          <Box
            key={card.id}
            onClick={() => {
              if (!card.clickableStatus) return;
              onSelectStatus(isSelected ? 'All' : card.clickableStatus);
            }}
            sx={{
              p: 2,
              borderRadius: 'var(--radius-lg)',
              backgroundColor: 'var(--surface-card)',
              border: `1px solid ${isSelected ? card.border : 'var(--border-structural)'}`,
              boxShadow: 'var(--shadow-card)',
              cursor: card.clickableStatus ? 'pointer' : 'default',
              transition: 'all 0.18s var(--ease-standard)',
              ...(card.clickableStatus
                ? {
                    '&:hover': {
                      borderColor: card.border,
                      backgroundColor: 'var(--surface-card-hover)',
                      transform: 'translateY(-1px)',
                    },
                  }
                : {}),
            }}
          >
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography
                variant="caption"
                sx={{
                  color: 'var(--text-secondary)',
                  fontWeight: 600,
                  fontSize: '0.78rem',
                }}
              >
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
                  flexShrink: 0,
                }}
              >
                <Icon size={15} strokeWidth={2.1} />
              </Box>
            </Stack>

            <Typography
              variant="h4"
              className="tabular-nums"
              sx={{
                mt: 1,
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: { xs: '1.4rem', sm: '1.65rem' },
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
              sx={{
                display: 'block',
                mt: 0.45,
                color: 'var(--text-muted)',
                fontWeight: 500,
              }}
            >
              {card.sub}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
