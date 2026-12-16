import { useEffect } from 'react';
import { Box, Button } from '@mui/material';
import { Save } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams } from 'react-router';
import { useProfile } from '../../lib/hooks/useProfile';
import { editProfileSchema, type EditProfileSchema } from '../../lib/schemas/editProfileSchema';
import TextInput from '../../app/shared/components/TextInput';
import { useI18n } from '../../app/i18n/i18nContext';

type Props = {
  setEditProfileMode: (editProfileMode: boolean) => void;
};

export default function ProfileEditForm({ setEditProfileMode }: Props) {
  const { id } = useParams();
  const { editProfile, profile } = useProfile(id);
  const { t } = useI18n();

  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isValid },
  } = useForm<EditProfileSchema>({
    mode: 'onTouched',
    resolver: zodResolver(editProfileSchema),
  });

  useEffect(() => {
    reset({
      displayName: profile?.displayName ?? '',
      bio: profile?.bio || '',
    });
  }, [profile, reset]);

  const onSubmit = (data: EditProfileSchema) => {
    editProfile.mutate(data, {
      onSuccess: () => setEditProfileMode(false),
    });
  };

  return (
    <Box
      component="form"
      onSubmit={handleSubmit(onSubmit)}
      sx={{ display: 'flex', flexDirection: 'column', gap: 2.25, maxWidth: 560 }}
    >
      <TextInput label={t('profileDisplayName')} control={control} name="displayName" />
      <TextInput multiline rows={4} label={t('profileBioLabel')} control={control} name="bio" />

      <Box>
        <Button
          type="submit"
          variant="contained"
          startIcon={<Save size={16} />}
          disabled={!isValid || !isDirty || editProfile.isPending}
          sx={{
            px: 2.5,
            backgroundColor: 'var(--brand-primary)',
            color: 'var(--brand-primary-fg)',
            '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
          }}
        >
          {t('profileSaveBtn')}
        </Button>
      </Box>
    </Box>
  );
}
