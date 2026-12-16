import { useState } from 'react';
import { Box, Stack } from '@mui/material';
import { Image as ImageIcon, User } from 'lucide-react';
import { useI18n } from '../../app/i18n/i18nContext';
import ProfileAbout from './ProfileAbout';
import ProfilePhotos from './ProfilePhotos';

export default function ProfileContent() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState<'about' | 'photos'>('about');

  const tabs = [
    { id: 'about' as const, label: t('profileTabAbout'), icon: User },
    { id: 'photos' as const, label: t('profileTabPhotos'), icon: ImageIcon },
  ];

  return (
    <Box className="dual-cue-card" sx={{ overflow: 'hidden' }}>
      <Box sx={{ px: { xs: 2, md: 3 }, pt: 2, pb: 2, borderBottom: '1px solid var(--border-subtle)' }}>
        <Stack direction="row" spacing={1}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <Box
                key={tab.id}
                component="button"
                type="button"
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.8,
                  px: 1.75,
                  py: 0.85,
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.84rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  transition: 'all 0.16s ease',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                    color: active ? 'var(--brand-secondary)' : 'var(--text-primary)',
                  },
                }}
              >
                <Icon size={15} />
                {tab.label}
              </Box>
            );
          })}
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 2.5, md: 3 } }}>
        {activeTab === 'about' ? <ProfileAbout /> : <ProfilePhotos />}
      </Box>
    </Box>
  );
}
