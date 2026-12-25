import { useState } from 'react';
import { useParams } from 'react-router';
import { Box, Button, Stack, Typography } from '@mui/material';
import { Pencil, X } from 'lucide-react';
import { useProfile } from '../../lib/hooks/useProfile';
import { useI18n } from '../../app/i18n/i18nContext';
import ProfileEditForm from './ProfileEditForm';

export default function ProfileAbout() {
  const { id } = useParams();
  const { profile, isCurrentUser } = useProfile(id);
  const { t } = useI18n();
  const [editProfileMode, setEditProfileMode] = useState(false);

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Typography variant="h6" sx={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.05rem', color: 'var(--text-primary)' }}>
          {t('profileAboutTitle')} {profile?.displayName}
        </Typography>

        {isCurrentUser && (
          <Button
            size="small"
            variant={editProfileMode ? 'outlined' : 'contained'}
            startIcon={editProfileMode ? <X size={14} /> : <Pencil size={14} />}
            onClick={() => setEditProfileMode(!editProfileMode)}
            sx={
              editProfileMode
                ? {
                    borderColor: 'var(--border-structural)',
                    color: 'var(--text-primary)',
                    backgroundColor: 'var(--surface-subblock)',
                    '&:hover': { borderColor: 'var(--border-strong)' },
                  }
                : {
                    backgroundColor: 'var(--brand-primary)',
                    color: 'var(--brand-primary-fg)',
                    '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
                  }
            }
          >
            {editProfileMode ? t('profileCancelBtn') : t('profileEditBtn')}
          </Button>
        )}
      </Stack>

      {editProfileMode ? (
        <ProfileEditForm setEditProfileMode={setEditProfileMode} />
      ) : (
        <Typography
          variant="body1"
          sx={{
            whiteSpace: 'pre-wrap',
            color: profile?.bio ? 'var(--text-primary)' : 'var(--text-secondary)',
            lineHeight: 1.65,
            fontSize: '0.94rem',
          }}
        >
          {profile?.bio || t('profileNoBio')}
        </Typography>
      )}
    </Box>
  );
}
