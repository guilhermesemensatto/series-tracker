import { useCallback, useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, IconButton, InputAdornment, Stack, Tooltip, Typography } from '@mui/material';
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  MailCheck,
  RefreshCw,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router';
import { toast } from 'react-toastify';
import { AccountApi } from '../../lib/api/agent';
import type { RegisterResponse } from '../../lib/types/shows';
import { registerSchema, type RegisterSchema } from '../../lib/schemas/registerSchema';
import { useAccount } from '../../lib/hooks/useAccount';
import TextInput from '../../app/shared/components/TextInput';
import BrandLogo from '../../app/shared/components/BrandLogo';
import { useI18n } from '../../app/i18n/i18nContext';
import AuthShowcaseShell from './auth-layouts/AuthShowcaseShell';

export default function RegisterForm() {
  const { currentUser } = useAccount();
  const { t, lang } = useI18n();
  const location = useLocation();
  const [rollingHandle, setRollingHandle] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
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

  const watchedHandle = useWatch({ control, name: 'publicHandle' });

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
    if (currentUser) return;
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
  }, [setValue, currentUser]);

  if (currentUser) {
    return <Navigate to="/dashboard" replace />;
  }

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
      <AuthShowcaseShell mode="register">
        <Box
          className="dual-cue-card"
          sx={{
            width: '100%',
            p: { xs: 3, sm: 4 },
            borderRadius: 'var(--radius-xl)',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Box
            sx={{
              width: 52,
              height: 52,
              borderRadius: 'var(--radius-lg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: 'var(--status-completed-bg)',
              color: 'var(--status-completed-fg)',
              border: '1px solid var(--status-completed-border)',
            }}
          >
            <MailCheck size={26} />
          </Box>

          <Typography variant="h5" sx={{ fontWeight: 700, fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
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
              py: 0.75,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--brand-secondary-soft)',
              border: '1px solid var(--brand-secondary-border)',
              color: 'var(--brand-secondary)',
              fontWeight: 700,
              fontSize: '0.92rem',
            }}
          >
            <ShieldCheck size={15} />@{registered.publicHandle}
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
              <Typography variant="caption" sx={{ fontWeight: 700, color: 'var(--status-paused-fg)', display: 'block', mb: 0.5 }}>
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
      </AuthShowcaseShell>
    );
  }

  return (
    <AuthShowcaseShell mode="register">
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        className="dual-cue-card"
        sx={{
          width: '100%',
          p: { xs: 2.75, sm: 3.5 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
          borderRadius: 'var(--radius-xl)',
        }}
      >
        {/* Top Brand + Segmented Auth Mode Switch */}
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
          <BrandLogo size="sm" />
          <Stack
            direction="row"
            sx={{
              p: 0.35,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--surface-subblock)',
              border: '1px solid var(--border-structural)',
            }}
          >
            <Box
              component={Link}
              to={`/login${location.search}`}
              sx={{
                px: 1.35,
                py: 0.4,
                borderRadius: 'var(--radius-pill)',
                color: 'var(--text-secondary)',
                fontSize: '0.73rem',
                fontWeight: 600,
                textDecoration: 'none',
                '&:hover': { color: 'var(--text-primary)' },
              }}
            >
              {t('authSwitchLogin')}
            </Box>
            <Box
              sx={{
                px: 1.35,
                py: 0.4,
                borderRadius: 'var(--radius-pill)',
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                fontSize: '0.73rem',
                fontWeight: 700,
              }}
            >
              {t('authSwitchRegister')}
            </Box>
          </Stack>
        </Stack>

        <Box>
          <Typography
            variant="h5"
            component="h1"
            sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
          >
            {t('registerTitle')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.4 }}>
            {t('registerSubtitle')}
          </Typography>
        </Box>

        <TextInput
          label={t('loginEmail')}
          control={control}
          name="email"
          autoComplete="email"
          slotProps={{ inputLabel: { shrink: true } }}
        />

        <TextInput
          label={t('registerName')}
          control={control}
          name="displayName"
          autoComplete="name"
          slotProps={{ inputLabel: { shrink: true } }}
        />

        {/* Auto-Generated Anonymous Community Handle + Live Community Identity Preview */}
        <Box>
          <TextInput
            label={t('registerHandleLabel')}
            control={control}
            name="publicHandle"
            slotProps={{
              inputLabel: { shrink: true },
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <AtSign size={15} style={{ color: 'var(--brand-secondary)' }} />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title={t('registerHandleRoll')} placement="top" arrow>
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

          {watchedHandle && (
            <Stack
              direction="row"
              spacing={0.85}
              sx={{
                mt: 0.85,
                px: 1.25,
                py: 0.6,
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--brand-secondary-soft)',
                border: '1px solid var(--brand-secondary-border)',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Typography variant="caption" sx={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>
                {t('authHandlePreviewLabel')}
              </Typography>
              <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', color: 'var(--brand-secondary)' }}>
                <ShieldCheck size={13} />
                <Typography variant="caption" sx={{ fontWeight: 800, fontSize: '0.74rem' }}>
                  @{watchedHandle}
                </Typography>
              </Stack>
            </Stack>
          )}
        </Box>

        <TextInput
          label={t('loginPassword')}
          type={showPassword ? 'text' : 'password'}
          control={control}
          name="password"
          autoComplete="new-password"
          slotProps={{
            inputLabel: { shrink: true },
            input: {
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? t('authPasswordHide') : t('authPasswordShow')}
                    sx={{ color: 'var(--text-muted)' }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </IconButton>
                </InputAdornment>
              ),
            },
          }}
        />

        <Button
          type="submit"
          disabled={!isValid || isSubmitting}
          variant="contained"
          size="large"
          startIcon={<UserPlus size={17} />}
          sx={{
            mt: 0.35,
            py: 1.2,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
            '&.Mui-disabled': {
              backgroundColor: 'var(--brand-primary)',
              color: 'var(--brand-primary-fg)',
              opacity: 0.48,
            },
          }}
        >
          {t('registerSubmit')}
        </Button>

        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
          {t('registerHasAccount')}{' '}
          <Box
            component={Link}
            to={`/login${location.search}`}
            sx={{
              color: 'var(--brand-secondary)',
              fontWeight: 600,
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            {t('registerSignInLink')}
          </Box>
        </Typography>
      </Box>
    </AuthShowcaseShell>
  );
}
