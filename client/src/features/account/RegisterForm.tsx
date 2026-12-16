import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Clapperboard, UserPlus } from 'lucide-react';
import { Link } from 'react-router';
import { useAccount } from '../../lib/hooks/useAccount';
import { registerSchema, type RegisterSchema } from '../../lib/schemas/registerSchema';
import TextInput from '../../app/shared/components/TextInput';
import { useI18n } from '../../app/i18n/i18nContext';

export default function RegisterForm() {
  const { registerUser } = useAccount();
  const { t } = useI18n();

  const {
    control,
    handleSubmit,
    setError,
    formState: { isValid, isSubmitting },
  } = useForm<RegisterSchema>({
    mode: 'onTouched',
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = async (data: RegisterSchema) => {
    await registerUser.mutateAsync(data, {
      onError: (error) => {
        if (Array.isArray(error)) {
          error.forEach((err) => {
            if (err.includes('Email')) setError('email', { message: err });
            else if (err.includes('Password')) setError('password', { message: err });
          });
        }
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
          'radial-gradient(ellipse 60% 50% at 50% 10%, var(--brand-secondary-soft) 0%, transparent 65%)',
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
        <Stack alignItems="center" textAlign="center" spacing={1} sx={{ mb: 0.5 }}>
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

        <Typography variant="body2" textAlign="center" sx={{ color: 'var(--text-secondary)', mt: 0.5 }}>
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
