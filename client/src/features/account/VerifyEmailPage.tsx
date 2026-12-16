import { useEffect, useState } from 'react';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Link, useSearchParams } from 'react-router';
import { AccountApi } from '../../lib/api/agent';
import { useI18n } from '../../app/i18n/i18nContext';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { t } = useI18n();
  const userId = params.get('userId');
  const token = params.get('token');
  const missingParams = !userId || !token;
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    missingParams ? 'error' : 'loading',
  );
  const [handle, setHandle] = useState<string | null>(null);

  useEffect(() => {
    if (missingParams || !userId || !token) return;
    let active = true;

    AccountApi.verifyEmail(userId, token)
      .then((res) => {
        if (!active) return;
        if (res.verified) {
          setHandle(res.publicHandle ?? null);
          setStatus('success');
        } else {
          setStatus('error');
        }
      })
      .catch(() => {
        if (active) setStatus('error');
      });

    return () => {
      active = false;
    };
  }, [missingParams, userId, token]);

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - var(--navbar-height))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 5,
      }}
    >
      <Box
        className="dual-cue-card"
        sx={{
          width: '100%',
          maxWidth: 460,
          p: { xs: 3, sm: 4 },
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 2,
        }}
      >
        {status === 'loading' ? (
          <>
            <CircularProgress size={36} sx={{ color: 'var(--brand-secondary)' }} />
            <Typography variant="body1" sx={{ fontWeight: 600, color: 'var(--text-primary)' }}>
              {t('verifyChecking')}
            </Typography>
          </>
        ) : status === 'success' ? (
          <>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--status-completed-bg)',
                color: 'var(--status-completed-fg)',
                border: '1px solid var(--status-completed-border)',
              }}
            >
              <CheckCircle2 size={30} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {t('verifySuccessTitle')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('verifySuccessDesc')}
            </Typography>
            {handle && (
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.7,
                  px: 2,
                  py: 0.75,
                  borderRadius: 'var(--radius-pill)',
                  backgroundColor: 'var(--brand-secondary-soft)',
                  border: '1px solid var(--brand-secondary-border)',
                  color: 'var(--brand-secondary)',
                  fontWeight: 800,
                }}
              >
                <ShieldCheck size={15} />@{handle}
              </Box>
            )}
            <Button
              component={Link}
              to="/login"
              variant="contained"
              size="large"
              sx={{
                mt: 1,
                px: 4,
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
              }}
            >
              {t('verifyGoLoginBtn')}
            </Button>
          </>
        ) : (
          <>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'var(--status-dropped-bg)',
                color: 'var(--status-dropped-fg)',
                border: '1px solid var(--status-dropped-border)',
              }}
            >
              <AlertTriangle size={28} />
            </Box>
            <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
              {t('verifyErrorTitle')}
            </Typography>
            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {t('verifyErrorDesc')}
            </Typography>
            <Button
              component={Link}
              to="/login"
              variant="outlined"
              sx={{
                mt: 1,
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              {t('verifyGoLoginBtn')}
            </Button>
          </>
        )}
      </Box>
    </Box>
  );
}
