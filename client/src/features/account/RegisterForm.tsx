import { useCallback, useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Container, IconButton, InputAdornment, Stack, Tooltip, Typography } from '@mui/material';
import {
  ArrowRight,
  AtSign,
  BarChart3,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { Link, Navigate } from 'react-router';
import { toast } from 'react-toastify';
import { AccountApi } from '../../lib/api/agent';
import type { RegisterResponse } from '../../lib/types/shows';
import { registerSchema, type RegisterSchema } from '../../lib/schemas/registerSchema';
import { useAccount } from '../../lib/hooks/useAccount';
import TextInput from '../../app/shared/components/TextInput';
import BrandLogo from '../../app/shared/components/BrandLogo';
import { useI18n } from '../../app/i18n/i18nContext';

export default function RegisterForm() {
  const { currentUser } = useAccount();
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
      </Box>
    );
  }

  const highlights = [
    { icon: CheckCircle2, label: t('homeFeat1Title'), color: 'var(--status-completed-fg)' },
    { icon: Search, label: t('homeFeat2Title'), color: 'var(--brand-secondary)' },
    { icon: BarChart3, label: t('homeFeat3Title'), color: 'var(--brand-primary-text)' },
  ];

  return (
    <Box
      sx={{
        minHeight: 'calc(100vh - var(--navbar-height))',
        display: 'flex',
        alignItems: 'center',
        py: { xs: 4, md: 6 },
      }}
    >
      <Container maxWidth="lg" sx={{ px: { xs: 2, sm: 3 } }}>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: { xs: 3, md: 6 },
            alignItems: 'center',
            maxWidth: 980,
            mx: 'auto',
          }}
        >
          {/* Left Editorial Column (Desktop) */}
          <Box sx={{ display: { xs: 'none', md: 'block' }, pr: 2 }}>
            <BrandLogo size="lg" />

            <Typography
              variant="h3"
              sx={{
                mt: 3,
                fontFamily: 'var(--font-display)',
                fontWeight: 700,
                fontSize: '2.05rem',
                lineHeight: 1.14,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                textWrap: 'balance',
              }}
            >
              {t('homeFeaturesHeading')}
            </Typography>

            <Typography variant="body1" sx={{ mt: 1.5, color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: 440 }}>
              {t('homeHeroSubtitle')}
            </Typography>

            <Stack spacing={1.35} sx={{ mt: 3.5, pt: 3, borderTop: '1px solid var(--border-subtle)' }}>
              {highlights.map((item) => {
                const Icon = item.icon;
                return (
                  <Stack key={item.label} direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
                    <Icon size={16} style={{ color: item.color, flexShrink: 0 }} />
                    <Typography variant="body2" sx={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                      {item.label}
                    </Typography>
                  </Stack>
                );
              })}
            </Stack>
          </Box>

          {/* Right Form Card */}
          <Box
            component="form"
            onSubmit={handleSubmit(onSubmit)}
            className="dual-cue-card"
            sx={{
              width: '100%',
              maxWidth: { xs: 460, md: 'none' },
              mx: 'auto',
              p: { xs: 3, sm: 4 },
              display: 'flex',
              flexDirection: 'column',
              gap: 2.15,
            }}
          >
            <Box>
              <Box sx={{ display: { xs: 'inline-flex', md: 'none' }, mb: 2 }}>
                <BrandLogo size="sm" />
              </Box>
              <Typography
                variant="h5"
                component="h1"
                sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, color: 'var(--text-primary)' }}
              >
                {t('registerTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.45 }}>
                {t('registerSubtitle')}
              </Typography>
            </Box>

            <TextInput label={t('loginEmail')} control={control} name="email" />
            <TextInput label={t('registerName')} control={control} name="displayName" />

            {/* Auto-Generated Anonymous Community Handle Field (explicit shrink prevents border-notch clash) */}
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
              <Typography variant="caption" sx={{ color: 'var(--text-muted)', display: 'block', mt: 0.55, ml: 0.25 }}>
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

            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.25 }}>
              {t('registerHasAccount')}{' '}
              <Box
                component={Link}
                to="/login"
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
        </Box>
      </Container>
    </Box>
  );
}
