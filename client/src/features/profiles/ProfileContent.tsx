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
      <Box sx={{ px: { xs: 2, md: 3 }, borderBottom: '1px solid var(--border-subtle)' }}>
        <Stack direction="row" spacing={1}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <Box
                key={tab.id}
                component="button"
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                sx={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 0.75,
                  px: 1.5,
                  py: 1.4,
                  border: 'none',
                  backgroundColor: 'transparent',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  transition: 'color var(--duration-fast) var(--ease-standard)',
                  '&:hover': {
                    color: 'var(--text-primary)',
                  },
                  '&::after': {
                    content: '""',
                    position: 'absolute',
                    left: 8,
                    right: 8,
                    bottom: 0,
                    height: 2,
                    borderRadius: '2px 2px 0 0',
                    backgroundColor: 'var(--brand-primary)',
                    transform: active ? 'scaleX(1)' : 'scaleX(0)',
                    transition: 'transform var(--duration-fast) var(--ease-standard)',
                  },
                }}
              >
                <Icon size={15} style={{ color: active ? 'var(--brand-primary-text)' : 'inherit' }} />
                {tab.label}
              </Box>
            );
          })}
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 2.25, md: 3 } }}>
        {activeTab === 'about' ? <ProfileAbout /> : <ProfilePhotos />}
      </Box>
    </Box>
  );
}
