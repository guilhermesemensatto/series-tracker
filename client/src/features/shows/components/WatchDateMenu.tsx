import { useState } from 'react';
import { Box, Button, Divider, Menu, Stack, TextField, Typography } from '@mui/material';
import { Calendar, CalendarClock, Clock, EyeOff } from 'lucide-react';
import type { WatchDateMode } from '../../../lib/types/shows';
import { useI18n } from '../../../app/i18n/i18nContext';

interface WatchDateMenuProps {
  anchorEl: HTMLElement | null;
  open: boolean;
  onClose: () => void;
  onSelect: (mode: WatchDateMode, customDate?: string) => void;
  defaultDate?: string;
}

export default function WatchDateMenu({
  anchorEl,
  open,
  onClose,
  onSelect,
  defaultDate,
}: WatchDateMenuProps) {
  const { t } = useI18n();
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [customDate, setCustomDate] = useState(
    defaultDate && defaultDate !== 'Unknown'
      ? defaultDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );

  const handleClose = () => {
    setShowDatePicker(false);
    onClose();
  };

  const handleChoose = (mode: WatchDateMode) => {
    if (mode === 'custom') {
      setShowDatePicker(true);
      return;
    }
    onSelect(mode);
    handleClose();
  };

  const options: {
    mode: WatchDateMode;
    title: string;
    desc: string;
    icon: typeof Clock;
    accent: string;
  }[] = [
    {
      mode: 'now',
      title: t('watchDateNow'),
      desc: t('watchDateNowDesc'),
      icon: Clock,
      accent: 'var(--brand-secondary)',
    },
    {
      mode: 'airDate',
      title: t('watchDateAirDate'),
      desc: t('watchDateAirDateDesc'),
      icon: CalendarClock,
      accent: 'var(--status-completed-fg)',
    },
    {
      mode: 'custom',
      title: t('watchDateCustom'),
      desc: t('watchDateCustomDesc'),
      icon: Calendar,
      accent: 'var(--status-plan-fg)',
    },
    {
      mode: 'unknownPast',
      title: t('watchDateUnknownPast'),
      desc: t('watchDateUnknownPastDesc'),
      icon: EyeOff,
      accent: 'var(--accent-rating)',
    },
  ];

  return (
    <Menu
      anchorEl={anchorEl}
      open={open}
      onClose={handleClose}
      slotProps={{
        paper: {
          sx: {
            width: 310,
            p: 1,
            backgroundColor: 'var(--surface-card)',
            backgroundImage: 'none',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-elevated)',
            borderRadius: '14px',
          },
        },
      }}
    >
      <Stack spacing={0.5}>
        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <Box
              key={opt.mode}
              component="button"
              type="button"
              onClick={() => handleChoose(opt.mode)}
              sx={{
                width: '100%',
                textAlign: 'left',
                border: '1px solid transparent',
                backgroundColor:
                  opt.mode === 'custom' && showDatePicker
                    ? 'var(--surface-subblock)'
                    : 'transparent',
                borderRadius: 'var(--radius-sm)',
                p: 1.15,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 1.25,
                transition: 'all 0.15s ease',
                '&:hover': {
                  backgroundColor: 'var(--surface-subblock)',
                  borderColor: 'var(--border-structural)',
                },
              }}
            >
              <Box
                sx={{
                  width: 28,
                  height: 28,
                  borderRadius: 'var(--radius-xs)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: 'var(--surface-subblock)',
                  border: '1px solid var(--border-structural)',
                  color: opt.accent,
                  flexShrink: 0,
                  mt: 0.15,
                }}
              >
                <Icon size={14} />
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.25 }}>
                  {opt.title}
                </Typography>
                <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mt: 0.25, lineHeight: 1.35 }}>
                  {opt.desc}
                </Typography>
              </Box>
            </Box>
          );
        })}
      </Stack>

      {showDatePicker && (
        <Box>
          <Divider sx={{ my: 1, borderColor: 'var(--border-subtle)' }} />
          <Stack spacing={1.25} sx={{ p: 0.75 }}>
            <TextField
              type="date"
              size="small"
              fullWidth
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              slotProps={{
                htmlInput: {
                  max: new Date().toISOString().slice(0, 10),
                },
              }}
            />
            <Button
              size="small"
              variant="contained"
              fullWidth
              disabled={!customDate}
              onClick={() => {
                onSelect('custom', customDate);
                handleClose();
              }}
              sx={{
                backgroundColor: 'var(--brand-primary)',
                color: 'var(--brand-primary-fg)',
                '&:hover': { backgroundColor: 'var(--brand-primary-hover)' },
              }}
            >
              {t('watchDateConfirm')}
            </Button>
          </Stack>
        </Box>
      )}
    </Menu>
  );
}
