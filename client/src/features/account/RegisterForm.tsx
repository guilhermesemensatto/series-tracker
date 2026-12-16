import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, IconButton, InputAdornment, Stack, Tooltip, Typography } from '@mui/material';
import {
  ArrowRight,
  AtSign,
  Clapperboard,
  MailCheck,
  RefreshCw,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router';
import { toast } from 'react-toastify';
import { AccountApi } from '../../lib/api/agent';
import type { RegisterResponse } from '../../lib/types/shows';
import { registerSchema, type RegisterSchema } from '../../lib/schemas/registerSchema';
import TextInput from '../../app/shared/components/TextInput';
import { useI18n } from '../../app/i18n/i18nContext';

export default function RegisterForm() {
  const { t, lang } = useI18n();
  const [rollingHandle, setRollingHandle] = useState(false);
  const [registered, setRegistered] = useState<RegisterResponse | null>(null);
  const [resending, setResending] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { isValid, isSubmitting },
  } = useForm<RegisterSchema>({
    mode: 'onTouched',
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: '',
      displayName: '',
      publicHandle: '',
      password: '',
    },
  });

  const rollAnonymousHandle = useCallback(() => {
    setRollingHandle(true);
    AccountApi.suggestHandle()
      .then((res) => {
        if (res?.publicHandle) {
          setValue('publicHandle', res.publicHandle, { shouldValidate: true });
        }
      })
      .catch(() => {})
      .finally(() => setRollingHandle(false));
  }, [setValue]);

  useEffect(() => {
    let active = true;
    AccountApi.suggestHandle()
      .then((res) => {
        if (active && res?.publicHandle) {
          setValue('publicHandle', res.publicHandle, { shouldValidate: true });
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [setValue]);

  const onSubmit = async (data: RegisterSchema) => {
    try {
      const res = await AccountApi.register({
        email: data.email,
        displayName: data.displayName,
        password: data.password,
        publicHandle: data.publicHandle || undefined,
        lang,
      });
      setRegistered(res);
    } catch (error) {
      if (Array.isArray(error)) {
        error.forEach((err: string) => {
          if (err.includes('Email')) setError('email', { message: err });
          else if (err.includes('Password')) setError('password', { message: err });
          else if (err.toLowerCase().includes('handle')) setError('publicHandle', { message: err });
        });
      }
    }
  };

  const handleResend = async () => {
    if (!registered) return;
    setResending(true);
    try {
      const res = await AccountApi.resendVerification(registered.email, lang);
      toast.success(t('verifyResentToast'));
      if (res.devVerificationUrl) {
        setRegistered({ ...registered, devVerificationUrl: res.devVerificationUrl });
      }
    } finally {
      setResending(false);
    }
  };

  if (registered) {
    const devPath = registered.devVerificationUrl
      ? registered.devVerificationUrl.replace(/^https?:\/\/[^/]+/, '')
      : null;

    return (
      <Box
        sx={{
          minHeight: 'calc(100vh - var(--navbar-height))',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: 2,
          py: 5,
          background:
            'radial-gradient(ellipse 60% 50% at 50% 10%, var(--brand-secondary-soft) 0%, transparent 65%)',
        }}
      >
        <Box
          className="dual-cue-card"
          sx={{
            width: '100%',
            maxWidth: 480,
            p: { xs: 3, sm: 4 },
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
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
              backgroundColor: 'var(--status-completed-bg)',
              color: 'var(--status-completed-fg)',
              border: '1px solid var(--status-completed-border)',
            }}
          >
            <MailCheck size={28} />
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 800, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
            {t('verifyPendingTitle')}
          </Typography>

          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {t('verifyPendingDesc')}
          </Typography>

          <Box
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.75,
              px: 2,
              py: 0.85,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--brand-secondary-soft)',
              border: '1px solid var(--brand-secondary-border)',
              color: 'var(--brand-secondary)',
              fontWeight: 800,
              fontSize: '0.95rem',
            }}
          >
            <ShieldCheck size={16} />@{registered.publicHandle}
          </Box>

          {devPath && (
            <Box
              className="dual-cue-subblock"
              sx={{
                width: '100%',
                p: 2,
                textAlign: 'left',
                borderColor: 'var(--status-paused-border)',
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 800, color: 'var(--status-paused-fg)', display: 'block', mb: 0.5 }}>
                {t('verifyDevBannerTitle')}
              </Typography>
              <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mb: 1.25 }}>
                {t('verifyDevBannerDesc')}
              </Typography>
              <Button
                component={Link}
                to={devPath}
                size="small"
                variant="contained"
                fullWidth
                endIcon={<ArrowRight size={15} />}
                sx={{
                  backgroundColor: 'var(--brand-secondary)',
                  color: 'var(--brand-secondary-fg)',
                  '&:hover': { backgroundColor: 'var(--brand-secondary-hover)' },
                }}
              >
                {t('verifyDevConfirmBtn')}
              </Button>
            </Box>
          )}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ width: '100%', mt: 1 }}>
            <Button
              variant="outlined"
              fullWidth
              disabled={resending}
              startIcon={<Send size={15} />}
              onClick={handleResend}
              sx={{
                borderColor: 'var(--border-structural)',
                color: 'var(--text-primary)',
                backgroundColor: 'var(--surface-subblock)',
              }}
            >
              {t('verifyResendBtn')}
            </Button>

            <Button
              component={Link}
              to="/login"
              variant="contained"
              fullWidth
              sx={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
              }}
            >
              {t('verifyGoLoginBtn')}
            </Button>
          </Stack>
        </Box>
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - var(--navbar-height))',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: 2,
        py: 5,
        background:
          'radial-gradient(ellipse 60% 50% at 50% 10%, var(--brand-secondary-soft) 0%, transparent 65%)',
      }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        className="dual-cue-card"
        sx={{
          width: '100%',
          maxWidth: 450,
          p: { xs: 3, sm: 4 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2.25,
        }}
      >
        <Stack spacing={1} sx={{ alignItems: "center", textAlign: "center", mb: 0.5 }}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-md)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              boxShadow: '0 8px 22px var(--brand-primary-soft)',
              mb: 0.5,
            }}
          >
            <Clapperboard size={24} />
          </Box>
          <Typography
            variant="h5"
            sx={{ fontFamily: 'var(--font-display)', fontWeight: 800, color: 'var(--text-primary)' }}
          >
            {t('registerTitle')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
            {t('registerSubtitle')}
          </Typography>
        </Stack>

        <TextInput label={t('loginEmail')} control={control} name="email" />
        <TextInput label={t('registerName')} control={control} name="displayName" />

        {/* Auto-Generated Anonymous Community Handle Field */}
        <Box>
          <TextInput
            label={t('registerHandleLabel')}
            control={control}
            name="publicHandle"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AtSign size={16} style={{ color: 'var(--brand-secondary)' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title={t('registerHandleRoll')} arrow>
                      <IconButton
                        size="small"
                        onClick={rollAnonymousHandle}
                        disabled={rollingHandle}
                        aria-label={t('registerHandleRoll')}
                        sx={{ color: 'var(--brand-secondary)' }}
                      >
                        <RefreshCw size={15} />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                ),
              },
            }}
          />
          <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mt: 0.5, ml: 0.5 }}>
            {t('registerHandleHelper')}
          </Typography>
        </Box>

        <TextInput label={t('loginPassword')} type="password" control={control} name="password" />

        <Button
          type="submit"
          disabled={!isValid || isSubmitting}
          variant="contained"
          size="large"
          startIcon={<UserPlus size={17} />}
          sx={{
            mt: 0.5,
            py: 1.25,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
            '&.Mui-disabled': {
              backgroundColor: 'var(--surface-subblock)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-structural)',
            },
          }}
        >
          {t('registerSubmit')}
        </Button>

        <Typography variant="body2" sx={{ textAlign: "center", color: 'var(--text-secondary)', mt: 0.5 }}>
          {t('registerHasAccount')}{' '}
          <Box
            component={Link}
            to="/login"
            sx={{
              color: 'var(--brand-secondary)',
              fontWeight: 700,
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            {t('registerSignInLink')}
          </Box>
        </Typography>
      </Box>
    </Box>
  );
}
