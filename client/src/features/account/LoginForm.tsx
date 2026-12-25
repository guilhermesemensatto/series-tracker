import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Container, Stack, Typography } from '@mui/material';
import { BarChart3, CheckCircle2, LogIn, Search } from 'lucide-react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../../lib/hooks/useAccount';
import { loginSchema, type LoginSchema } from '../../lib/schemas/loginSchema';
import TextInput from '../../app/shared/components/TextInput';
import BrandLogo from '../../app/shared/components/BrandLogo';
import { useI18n } from '../../app/i18n/i18nContext';

export default function LoginForm() {
  const { currentUser, loginUser } = useAccount();
  const { t } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    control,
    handleSubmit,
    formState: { isValid, isSubmitting },
  } = useForm<LoginSchema>({
    mode: 'onTouched',
    resolver: zodResolver(loginSchema),
  });

  if (currentUser) {
    return <Navigate to="/dashboard" replace />;
  }

  const onSubmit = async (data: LoginSchema) => {
    await loginUser.mutateAsync(data, {
      onSuccess: () => {
        navigate(location.state?.from || '/dashboard');
      },
    });
  };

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
            gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' },
            gap: { xs: 3, md: 6 },
            alignItems: 'center',
            maxWidth: 960,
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
                fontSize: '2.1rem',
                lineHeight: 1.14,
                letterSpacing: '-0.03em',
                color: 'var(--text-primary)',
                textWrap: 'balance',
              }}
            >
              {t('homeHeroTitle1')}{' '}
              <Box component="span" sx={{ color: 'var(--brand-primary-text)' }}>
                {t('homeHeroTitle2')}
              </Box>
            </Typography>

            <Typography variant="body1" sx={{ mt: 1.75, color: 'var(--text-secondary)', lineHeight: 1.65, maxWidth: 440 }}>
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
              maxWidth: { xs: 440, md: 'none' },
              mx: 'auto',
              p: { xs: 3, sm: 4 },
              display: 'flex',
              flexDirection: 'column',
              gap: 2.25,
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
                {t('loginTitle')}
              </Typography>
              <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.5, textWrap: 'balance' }}>
                {t('loginSubtitle')}
              </Typography>
            </Box>

            <TextInput label={t('loginEmail')} control={control} name="email" />
            <TextInput label={t('loginPassword')} type="password" control={control} name="password" />

            <Button
              type="submit"
              disabled={!isValid || isSubmitting}
              variant="contained"
              size="large"
              startIcon={<LogIn size={17} />}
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
              {t('loginSubmit')}
            </Button>

            <Typography variant="body2" sx={{ color: 'var(--text-secondary)', mt: 0.25 }}>
              {t('loginNoAccount')}{' '}
              <Box
                component={Link}
                to="/register"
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
        </Box>
      </Container>
    </Box>
  );
}
