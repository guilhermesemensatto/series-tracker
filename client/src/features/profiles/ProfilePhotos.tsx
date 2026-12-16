import { useState } from 'react';
import { useParams } from 'react-router';
import { Box, Button, IconButton, Skeleton, Stack, Typography } from '@mui/material';
import { Plus, Star, Trash2, X } from 'lucide-react';
import { useProfile } from '../../lib/hooks/useProfile';
import PhotoUploadWidget from '../../app/shared/components/PhotoUploadWidget';
import { useI18n } from '../../app/i18n/i18nContext';

export default function ProfilePhotos() {
  const { id } = useParams();
  const { t } = useI18n();
  const {
    photos,
    loadingPhotos,
    isCurrentUser,
    uploadPhoto,
    profile,
    setMainPhoto,
    deletePhoto,
  } = useProfile(id);
  const [editMode, setEditMode] = useState(false);

  const handlePhotoUpload = (file: Blob) => {
    uploadPhoto.mutate(file, {
      onSuccess: () => setEditMode(false),
    });
  };

  if (loadingPhotos) {
    return (
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 2 }}>
        {[1, 2, 3, 4].map((n) => (
          <Skeleton key={n} variant="rounded" sx={{ aspectRatio: '1 / 1', height: 'auto' }} />
        ))}
      </Box>
    );
  }

  return (
    <Box>
      <Stack direction="row" sx={{ justifyContent: "space-between", alignItems: "center", mb: 2 }}>
        <Typography variant="h6" sx={{ fontWeight: 700, color: 'var(--text-primary)' }}>
          {t('profilePhotosTitle')}
        </Typography>

        {isCurrentUser && (
          <Button
            size="small"
            variant="outlined"
            startIcon={editMode ? <X size={15} /> : <Plus size={15} />}
            onClick={() => setEditMode(!editMode)}
            sx={{
              borderColor: 'var(--border-structural)',
              color: 'var(--text-primary)',
              backgroundColor: 'var(--surface-subblock)',
            }}
          >
            {editMode ? t('profileCancelBtn') : t('profileAddPhoto')}
          </Button>
        )}
      </Stack>

      {editMode ? (
        <PhotoUploadWidget uploadPhoto={handlePhotoUpload} loading={uploadPhoto.isPending} />
      ) : !photos || photos.length === 0 ? (
        <Box className="dual-cue-subblock" sx={{ p: 4, textAlign: 'center' }}>
          <Typography variant="body2" sx={{ color: 'var(--text-secondary)' }}>
            {t('profileNoPhotos')}
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
            gap: 2,
          }}
        >
          {photos.map((item) => {
            const isMain = item.url === profile?.imageUrl;
            return (
              <Box
                key={item.id}
                sx={{
                  position: 'relative',
                  aspectRatio: '1 / 1',
                  borderRadius: 'var(--radius-md)',
                  overflow: 'hidden',
                  border: `1px solid ${isMain ? 'var(--accent-rating)' : 'var(--border-structural)'}`,
                  backgroundColor: 'var(--surface-subblock)',
                }}
              >
                <img
                  src={item.url.replace('/upload/', '/upload/w_300,h_300,c_fill,f_auto,g_face/')}
                  alt="Profile"
                  loading="lazy"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />

                {isCurrentUser && (
                  <Stack
                    direction="row"
                    spacing={0.5}
                    sx={{ position: 'absolute', top: 8, right: 8 }}
                  >
                    <IconButton
                      size="small"
                      onClick={() => setMainPhoto.mutate(item)}
                      sx={{
                        width: 28,
                        height: 28,
                        backgroundColor: 'var(--scrim-poster-top)',
                        color: isMain ? 'var(--accent-rating)' : '#f8fafc',
                        border: '1px solid rgba(255,255,255,0.22)',
                      }}
                    >
                      <Star size={14} fill={isMain ? 'currentColor' : 'none'} />
                    </IconButton>

                    {!isMain && (
                      <IconButton
                        size="small"
                        onClick={() => deletePhoto.mutate(item.id)}
                        sx={{
                          width: 28,
                          height: 28,
                          backgroundColor: 'var(--scrim-poster-top)',
                          color: '#fda4af',
                          border: '1px solid rgba(255,255,255,0.22)',
                        }}
                      >
                        <Trash2 size={14} />
                      </IconButton>
                    )}
                  </Stack>
                )}
              </Box>
            );
          })}
        </Box>
      )}
    </Box>
  );
}
