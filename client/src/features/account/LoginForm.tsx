import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, IconButton, InputAdornment, Stack, Typography } from '@mui/material';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../../lib/hooks/useAccount';
import { loginSchema, type LoginSchema } from '../../lib/schemas/loginSchema';
import TextInput from '../../app/shared/components/TextInput';
import BrandLogo from '../../app/shared/components/BrandLogo';
import { useI18n } from '../../app/i18n/i18nContext';
import AuthShowcaseShell from './auth-layouts/AuthShowcaseShell';

export default function LoginForm() {
  const { currentUser, loginUser } = useAccount();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { isValid, isSubmitting },
  } = useForm<LoginSchema>({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
  });

  const rawReturnUrl = new URLSearchParams(location.search).get('returnUrl');
  const safeReturnUrl =
    rawReturnUrl && rawReturnUrl.startsWith('/') && !rawReturnUrl.startsWith('//')
      ? rawReturnUrl
      : null;
  const redirectTarget = safeReturnUrl || location.state?.from || '/dashboard';

  if (currentUser) {
    return <Navigate to={redirectTarget} replace />;
  }

  const onSubmit = async (data: LoginSchema) => {
    await loginUser.mutateAsync(data, {
      onSuccess: () => {
        navigate(redirectTarget, { replace: true });
      },
    });
  };

  return (
    <AuthShowcaseShell mode="login">
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        className="dual-cue-card"
        sx={{
          width: '100%',
          p: { xs: 3, sm: 3.75 },
          display: 'flex',
          flexDirection: 'column',
          gap: 2.25,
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
              {t('authSwitchLogin')}
            </Box>
            <Box
              component={Link}
              to={`/register${location.search}`}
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
            {t('loginTitle')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, textWrap: 'balance' }}>
            {t('loginSubtitle')}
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
          label={t('loginPassword')}
          type={showPassword ? 'text' : 'password'}
          control={control}
          name="password"
          autoComplete="current-password"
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
          startIcon={<LogIn size={17} />}
          sx={{
            mt: 0.5,
            py: 1.25,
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
          {t('loginSubmit')}
        </Button>

        <Typography variant="body2" sx={{ color: 'var(--text-secondary)', textAlign: 'center' }}>
          {t('loginNoAccount')}{' '}
          <Box
            component={Link}
            to={`/register${location.search}`}
            sx={{
              color: 'var(--brand-secondary)',
              fontWeight: 600,
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            {t('loginCreateLink')}
          </Box>
        </Typography>
      </Box>
    </AuthShowcaseShell>
  );
}
