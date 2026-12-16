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

  return (
    <Box className="dual-cue-card" sx={{ p: { xs: 2.5, md: 3.5 }, mb: 3 }}>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={3} sx={{ alignItems: { xs: 'flex-start', md: 'center' }, justifyContent: "space-between" }}
      >
        {/* User Identity */}
        <Stack direction="row" spacing={2.5} sx={{ alignItems: "center" }}>
          <Avatar
            src={profile.imageUrl}
            alt={profile.displayName}
            sx={{
              width: { xs: 76, sm: 96 },
              height: { xs: 76, sm: 96 },
              fontSize: '2rem',
              fontWeight: 800,
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              border: '2px solid var(--border-strong)',
            }}
          >
            {profile.displayName.charAt(0).toUpperCase()}
          </Avatar>

          <Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap", mb: 0.85 }}>
              {profile.publicHandle && (
                <Box
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    px: 1.2,
                    py: 0.35,
                    borderRadius: 'var(--radius-pill)',
                    fontSize: '0.76rem',
                    fontWeight: 800,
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
                  gap: 0.5,
                  px: 1.1,
                  py: 0.32,
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.7rem',
                  fontWeight: 700,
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
              sx={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                color: 'var(--text-primary)',
                lineHeight: 1.15,
              }}
            >
              {profile.displayName}
            </Typography>
          </Box>
        </Stack>

        {/* Action to Full Statistics */}
        <Button
          component={Link}
          to="/stats"
          variant="contained"
          startIcon={<BarChart3 size={17} />}
          sx={{
            px: 2.25,
            py: 1,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
          }}
        >
          {t('profileOpenStats')}
        </Button>
      </Stack>

      {/* Real Watch Stats Summary Strip */}
      {stats && (
        <Box
          sx={{
            mt: 3,
            pt: 2.5,
            borderTop: '1px solid var(--border-subtle)',
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(4, 1fr)' },
            gap: 1.5,
          }}
        >
          {[
            {
              label: t('profileStatsTitles'),
              value: String(stats.totalTracked),
              icon: Film,
              color: 'var(--brand-secondary)',
            },
            {
              label: t('kpiWatchedEps'),
              value: stats.totalWatchedEpisodes.toLocaleString(lang),
              icon: Tv,
              color: 'var(--status-completed-fg)',
            },
            {
              label: t('kpiWatchTime'),
              value: formatDuration(stats.totalWatchedMinutes),
              icon: Clock,
              color: 'var(--status-plan-fg)',
            },
            {
              label: t('statsAvgRating'),
              value: stats.ratedCount > 0 ? `${stats.averageRating.toFixed(1)} / 5` : '—',
              icon: Star,
              color: 'var(--accent-rating)',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Box key={item.label} className="dual-cue-subblock" sx={{ p: 1.5 }}>
                <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", color: 'var(--text-muted)' }}>
                  <Icon size={14} style={{ color: item.color }} />
                  <Typography variant="caption" sx={{ fontWeight: 600 }}>
                    {item.label}
                  </Typography>
                </Stack>
                <Typography
                  variant="h6"
                  className="tabular-nums"
                  sx={{
                    mt: 0.5,
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    color: 'var(--text-primary)',
                  }}
                >
                  {item.value}
                </Typography>
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
