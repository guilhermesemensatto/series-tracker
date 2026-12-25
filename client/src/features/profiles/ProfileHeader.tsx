import { Avatar, Box, Button, Stack, Typography } from '@mui/material';
import { BarChart3, Clock, Film, ShieldAlert, ShieldCheck, Star, Tv } from 'lucide-react';
import { Link } from 'react-router';
import type { ShowStatsData } from '../../lib/types/shows';
import { useI18n } from '../../app/i18n/i18nContext';

type Props = {
  profile: Profile;
  stats: ShowStatsData | null;
};

export default function ProfileHeader({ profile, stats }: Props) {
  const { t, lang, formatDuration } = useI18n();

  const summaryItems = stats
    ? [
        {
          label: t('profileStatsTitles'),
          value: String(stats.totalTracked),
          icon: Film,
          fg: 'var(--brand-secondary)',
          bg: 'var(--brand-secondary-soft)',
        },
        {
          label: t('kpiWatchedEps'),
          value: stats.totalWatchedEpisodes.toLocaleString(lang),
          icon: Tv,
          fg: 'var(--status-completed-fg)',
          bg: 'var(--status-completed-bg)',
        },
        {
          label: t('kpiWatchTime'),
          value: formatDuration(stats.totalWatchedMinutes),
          icon: Clock,
          fg: 'var(--status-plan-fg)',
          bg: 'var(--status-plan-bg)',
        },
        {
          label: t('statsAvgRating'),
          value: stats.ratedCount > 0 ? `${stats.averageRating.toFixed(1)} / 5` : '—',
          icon: Star,
          fg: 'var(--accent-rating)',
          bg: 'var(--accent-rating-soft)',
        },
      ]
    : [];

  return (
    <Box className="dual-cue-card" sx={{ mb: 2.5, overflow: 'hidden' }}>
      <Box sx={{ p: { xs: 2.25, md: 3 } }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2.5}
          sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
        >
          {/* User Identity */}
          <Stack direction="row" spacing={2.25} sx={{ alignItems: 'center' }}>
            <Avatar
              src={profile.imageUrl}
              alt={profile.displayName}
              sx={{
                width: { xs: 72, sm: 88 },
                height: { xs: 72, sm: 88 },
                fontSize: '1.85rem',
                fontWeight: 700,
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                border: '2px solid var(--border-strong)',
              }}
            >
              {profile.displayName.charAt(0).toUpperCase()}
            </Avatar>

            <Box>
              <Stack direction="row" spacing={0.85} useFlexGap sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.7 }}>
                {profile.publicHandle && (
                  <Box
                    sx={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      px: 1.1,
                      py: 0.28,
                      borderRadius: 'var(--radius-pill)',
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      backgroundColor: 'var(--brand-secondary-soft)',
                      border: '1px solid var(--brand-secondary-border)',
                      color: 'var(--brand-secondary)',
                    }}
                  >
                    @{profile.publicHandle}
                  </Box>
                )}

                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.45,
                    px: 1,
                    py: 0.26,
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '0.69rem',
                    fontWeight: 600,
                    backgroundColor: profile.emailConfirmed
                      ? 'var(--status-completed-bg)'
                      : 'var(--status-paused-bg)',
                    border: `1px solid ${profile.emailConfirmed ? 'var(--status-completed-border)' : 'var(--status-paused-border)'}`,
                    color: profile.emailConfirmed
                      ? 'var(--status-completed-fg)'
                      : 'var(--status-paused-fg)',
                  }}
                >
                  {profile.emailConfirmed ? <ShieldCheck size={12} /> : <ShieldAlert size={12} />}
                  {profile.emailConfirmed ? t('profileEmailVerified') : t('profileEmailUnverified')}
                </Box>
              </Stack>

              <Typography
                variant="h4"
                component="h1"
                sx={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: { xs: '1.55rem', sm: '1.9rem' },
                  color: 'var(--text-primary)',
                  lineHeight: 1.15,
                }}
              >
                {profile.displayName}
              </Typography>
            </Box>
          </Stack>

          {/* Secondary Action to Full Statistics (doesn't overpower Edit Profile below) */}
          <Button
            component={Link}
            to="/stats"
            variant="outlined"
            size="small"
            startIcon={<BarChart3 size={15} />}
            sx={{
              px: 1.85,
              py: 0.85,
              borderColor: 'var(--border-structural)',
              backgroundColor: 'var(--surface-subblock)',
              color: 'var(--text-primary)',
              '&:hover': {
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--surface-subblock-hover)',
              },
            }}
          >
            {t('profileOpenStats')}
          </Button>
        </Stack>
      </Box>

      {/* Unified Dual-Cue Metric Ribbon (consistent typography with Dashboard & Stats) */}
      {summaryItems.length > 0 && (
        <Box
          sx={{
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, minmax(0, 1fr))', sm: 'repeat(4, minmax(0, 1fr))' },
          }}
        >
          {summaryItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Box
                key={item.label}
                sx={{
                  px: { xs: 1.75, sm: 2.25 },
                  py: 1.5,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1.25,
                  minWidth: 0,
                  borderRight: {
                    xs: idx % 2 === 0 ? '1px solid var(--border-subtle)' : 'none',
                    sm: idx < 3 ? '1px solid var(--border-subtle)' : 'none',
                  },
                  borderBottom: {
                    xs: idx < 2 ? '1px solid var(--border-subtle)' : 'none',
                    sm: 'none',
                  },
                }}
              >
                <Box
                  sx={{
                    width: 32,
                    height: 32,
                    borderRadius: 'var(--radius-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: item.bg,
                    color: item.fg,
                    flexShrink: 0,
                  }}
                >
                  <Icon size={15} strokeWidth={2} />
                </Box>
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" noWrap sx={{ color: 'var(--text-secondary)', fontWeight: 600, display: 'block', fontSize: '0.72rem' }}>
                    {item.label}
                  </Typography>
                  <Typography
                    variant="h5"
                    className="tabular-nums"
                    sx={{
                      mt: 0.15,
                      fontFamily: 'var(--font-display)',
                      fontWeight: 700,
                      fontSize: { xs: '1.15rem', sm: '1.3rem' },
                      lineHeight: 1.15,
                      color: 'var(--text-primary)',
                    }}
                  >
                    {item.value}
                  </Typography>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
