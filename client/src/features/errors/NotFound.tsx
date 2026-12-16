import { Box, Button, Typography } from '@mui/material';
import { ArrowLeft, Compass } from 'lucide-react';
import { Link } from 'react-router';
import { useI18n } from '../../app/i18n/i18nContext';

export default function NotFound() {
  const { t } = useI18n();

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - var(--navbar-height))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
      }}
    >
      <Box
        className="dual-cue-card"
        sx={{
          maxWidth: 480,
          width: '100%',
          p: 5,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 1.75,
        }}
      >
        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: 'var(--radius-lg)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--brand-secondary-soft)',
            color: 'var(--brand-secondary)',
            border: '1px solid var(--brand-secondary-border)',
          }}
        >
          <Compass size={28} />
        </Box>
        <Typography variant="h5" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
          {t('notFoundTitle')}
        </Typography>
        <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
          {t('notFoundDesc')}
        </Typography>
        <Button
          component={Link}
          to="/dashboard"
          variant="contained"
          startIcon={<ArrowLeft size={16} />}
          sx={{
            mt: 1,
            px: 3,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
          }}
        >
          {t('returnDashboard')}
        </Button>
      </Box>
    </Box>
  );
}
