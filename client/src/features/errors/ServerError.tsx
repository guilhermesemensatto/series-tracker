import { Box, Button, Divider, Typography } from '@mui/material';
import { AlertTriangle, ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import { useI18n } from '../../app/i18n/i18nContext';

export default function ServerError() {
  const { state } = useLocation();
  const { t } = useI18n();
  const err = state?.error;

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
      <Box className="dual-cue-card" sx={{ maxWidth: 680, width: '100%', p: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--status-dropped-bg)',
              color: 'var(--status-dropped-fg)',
              border: '1px solid var(--status-dropped-border)',
            }}
          >
            <AlertTriangle size={22} />
          </Box>
          <Box>
            <Typography variant="h5" sx={{ fontWeight: 800, color: 'var(--text-primary)' }}>
              {err?.message || t('serverErrorTitle')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
              {t('serverErrorDesc')}
            </Typography>
          </Box>
        </Box>

        {err?.details && (
          <>
            <Divider sx={{ my: 2, borderColor: 'var(--border-subtle)' }} />
            <Box
              className="dual-cue-subblock"
              sx={{ p: 2, maxHeight: 280, overflow: 'auto', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-secondary)' }}
            >
              {err.details}
            </Box>
          </>
        )}

        <Button
          component={Link}
          to="/dashboard"
          variant="contained"
          startIcon={<ArrowLeft size={16} />}
          sx={{
            mt: 3,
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
