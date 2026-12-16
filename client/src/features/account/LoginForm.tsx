import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Clapperboard, LogIn } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAccount } from '../../lib/hooks/useAccount';
import { loginSchema, type LoginSchema } from '../../lib/schemas/loginSchema';
import TextInput from '../../app/shared/components/TextInput';
import { useI18n } from '../../app/i18n/i18nContext';

export default function LoginForm() {
  const { loginUser } = useAccount();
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

  const onSubmit = async (data: LoginSchema) => {
    await loginUser.mutateAsync(data, {
      onSuccess: () => {
        navigate(location.state?.from || '/dashboard');
      },
    });
  };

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
          'radial-gradient(ellipse 60% 50% at 50% 10%, var(--brand-primary-soft) 0%, transparent 65%)',
      }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit(onSubmit)}
        className="dual-cue-card"
        sx={{
          width: '100%',
          maxWidth: 430,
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
            {t('loginTitle')}
          </Typography>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
            {t('loginSubtitle')}
          </Typography>
        </Stack>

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
          {t('loginSubmit')}
        </Button>

        <Typography variant="body2" sx={{ textAlign: "center", color: 'var(--text-secondary)', mt: 0.5 }}>
          {t('loginNoAccount')}{' '}
          <Box
            component={Link}
            to="/register"
            sx={{
              color: 'var(--brand-secondary)',
              fontWeight: 700,
              textDecoration: 'none',
              '&:hover': { textDecoration: 'underline' },
            }}
          >
            {t('loginCreateLink')}
          </Box>
        </Typography>
      </Box>
    </Box>
  );
}
