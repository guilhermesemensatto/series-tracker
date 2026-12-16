import { useEffect, useState } from 'react';
import { Box, Container, Skeleton, Typography } from '@mui/material';
import { useParams } from 'react-router';
import { useProfile } from '../../lib/hooks/useProfile';
import { Shows } from '../../lib/api/agent';
import type { ShowStatsData } from '../../lib/types/shows';
import { useI18n } from '../../app/i18n/i18nContext';
import ProfileHeader from './ProfileHeader';
import ProfileContent from './ProfileContent';

export default function ProfilePage() {
  const { id } = useParams();
  const { profile, loadingProfile } = useProfile(id);
  const { t } = useI18n();
  const [stats, setStats] = useState<ShowStatsData | null>(null);

  useEffect(() => {
    Shows.stats()
      .then((res) => setStats(res))
      .catch(() => setStats(null));
  }, [id]);

  if (loadingProfile) {
    return (
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Skeleton variant="rounded" height={190} sx={{ mb: 3 }} />
        <Skeleton variant="rounded" height={320} />
      </Container>
    );
  }

  if (!profile) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Box className="dual-cue-card" sx={{ p: 5, textAlign: 'center' }}>
          <Typography variant="h6" fontWeight={700} sx={{ color: 'var(--text-primary)' }}>
            {t('profileNotFound')}
          </Typography>
        </Box>
      </Container>
    );
  }

  return (
    <Box sx={{ py: { xs: 3, md: 4 }, minHeight: 'calc(100vh - var(--navbar-height))' }}>
      <Container maxWidth="lg">
        <ProfileHeader profile={profile} stats={stats} />
        <ProfileContent />
      </Container>
    </Box>
  );
}
