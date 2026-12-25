import { useState } from 'react';
import { Box, IconButton, Popover, Stack, Tooltip, Typography } from '@mui/material';
import { Check, Globe, Moon, Palette, SlidersHorizontal, Sun } from 'lucide-react';
import { useAppTheme, type PaletteId } from '../theme/themeContext';
import { useI18n } from '../i18n/i18nContext';

const PALETTE_PREVIEWS: { id: PaletteId; swatches: string[] }[] = [
  { id: 'atelier', swatches: ['#111318', '#e85d4a', '#2ec4b6', '#f5b841'] },
  { id: 'aurora', swatches: ['#11101b', '#8b5cf6', '#22d3ee', '#facc15'] },
];

export default function ThemeLanguageControls() {
  const { mode, palette, setMode, toggleMode, setPalette } = useAppTheme();
  const { lang, setLang, t } = useI18n();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const open = Boolean(anchorEl);

  return (
    <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
      {/* Desktop / Tablet (sm+): Compact PT/EN segmented switch */}
      <Tooltip title={t('langSwitchTooltip')} arrow>
        <Box
          role="group"
          aria-label="Language switcher"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            alignItems: 'center',
            p: '2px',
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px solid var(--border-structural)',
          }}
        >
          {(['pt-BR', 'en'] as const).map((code) => {
            const active = lang === code;
            return (
              <Box
                key={code}
                component="button"
                type="button"
                onClick={() => setLang(code)}
                sx={{
                  border: active ? '1px solid var(--border-strong)' : '1px solid transparent',
                  cursor: 'pointer',
                  px: 1,
                  py: 0.45,
                  borderRadius: '6px',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.03em',
                  lineHeight: 1,
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  backgroundColor: active ? 'var(--surface-card)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                  '&:hover': {
                    color: 'var(--text-primary)',
                  },
                }}
              >
                {code === 'pt-BR' ? 'PT' : 'EN'}
              </Box>
            );
          })}
        </Box>
      </Tooltip>

      {/* Desktop / Tablet (sm+): 1-click Dark / Light toggle */}
      <Tooltip
        title={`${t('themeModeLabel')}: ${mode === 'dark' ? t('themeLight') : t('themeDark')}`}
        disableFocusListener
        arrow
      >
        <IconButton
          size="small"
          onClick={(e) => {
            toggleMode();
            if (e.detail > 0) e.currentTarget.blur();
          }}
          aria-label="Toggle dark and light theme"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            width: 34,
            height: 34,
            borderRadius: 'var(--radius-sm)',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px solid var(--border-structural)',
            color: mode === 'dark' ? 'var(--accent-rating)' : 'var(--text-primary)',
            transition: 'all var(--duration-fast) var(--ease-standard)',
            '&:hover': {
              backgroundColor: 'var(--surface-subblock-hover)',
              borderColor: 'var(--border-strong)',
            },
          }}
        >
          {mode === 'dark' ? <Sun size={15} strokeWidth={2} /> : <Moon size={15} strokeWidth={2} />}
        </IconButton>
      </Tooltip>

      {/* Desktop / Tablet (sm+): Palette popover trigger; Mobile (xs): Unified Appearance & Language trigger */}
      <Tooltip title={t('themeTitle')} arrow>
        <IconButton
          size="small"
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label={t('themeTitle')}
          aria-expanded={open}
          sx={{
            width: { xs: 36, sm: 34 },
            height: { xs: 36, sm: 34 },
            borderRadius: 'var(--radius-sm)',
            backgroundColor: open ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
            border: `1px solid ${open ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
            color: open ? 'var(--brand-primary-text)' : 'var(--text-primary)',
            transition: 'all var(--duration-fast) var(--ease-standard)',
            '&:hover': {
              backgroundColor: 'var(--surface-subblock-hover)',
              borderColor: 'var(--border-strong)',
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'inline-flex', sm: 'none' } }}>
            <SlidersHorizontal size={16} strokeWidth={1.9} />
          </Box>
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
            <Palette size={15} strokeWidth={1.9} />
          </Box>
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        marginThreshold={12}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              p: 2,
              width: { xs: 'min(268px, calc(100vw - 24px))', sm: 276 },
              backgroundColor: 'var(--surface-card)',
              backgroundImage: 'none',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-elevated)',
              borderRadius: 'var(--radius-lg)',
            },
          },
        }}
      >
        {/* Language section (especially accessible on mobile where quick toggle is collapsed) */}
        <Box sx={{ display: { xs: 'block', sm: 'none' }, mb: 2 }}>
          <Typography
            variant="caption"
            sx={{
              display: 'block',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              color: 'var(--text-muted)',
              mb: 1,
            }}
          >
            {t('themeLanguageLabel')}
          </Typography>
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {(
              [
                { code: 'pt-BR', label: 'Português' },
                { code: 'en', label: 'English' },
              ] as const
            ).map((item) => {
              const active = lang === item.code;
              return (
                <Box
                  key={item.code}
                  component="button"
                  type="button"
                  onClick={() => setLang(item.code)}
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 0.7,
                    py: 0.85,
                    px: 1.25,
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                    backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                    color: active ? 'var(--brand-primary-text)' : 'var(--text-secondary)',
                  }}
                >
                  <Globe size={14} />
                  {item.label}
                </Box>
              );
            })}
          </Box>
        </Box>

        <Typography
          variant="caption"
          sx={{
            display: 'block',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-muted)',
            mb: 1,
          }}
        >
          {t('themeModeLabel')}
        </Typography>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 1,
            mb: 2,
          }}
        >
          {(['dark', 'light'] as const).map((m) => {
            const active = mode === m;
            return (
              <Box
                key={m}
                component="button"
                type="button"
                onClick={() => setMode(m)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 0.75,
                  py: 0.9,
                  px: 1.5,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  },
                }}
              >
                {m === 'dark' ? <Moon size={14} /> : <Sun size={14} />}
                {m === 'dark' ? t('themeDark') : t('themeLight')}
              </Box>
            );
          })}
        </Box>

        <Typography
          variant="caption"
          sx={{
            display: 'block',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--text-muted)',
            mb: 1,
          }}
        >
          {t('themePaletteLabel')}
        </Typography>

        <Stack spacing={1}>
          {PALETTE_PREVIEWS.map((item) => {
            const active = palette === item.id;
            return (
              <Box
                key={item.id}
                component="button"
                type="button"
                onClick={() => setPalette(item.id)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 1.25,
                  width: '100%',
                  textAlign: 'left',
                  p: 1.25,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                  transition: 'all var(--duration-fast) var(--ease-standard)',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                  },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                    {item.id === 'atelier' ? t('paletteAtelier') : t('paletteAurora')}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mt: 0.25 }}>
                    {item.id === 'atelier' ? t('paletteAtelierDesc') : t('paletteAuroraDesc')}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={0.45} sx={{ alignItems: 'center', flexShrink: 0 }}>
                  {item.swatches.map((hex) => (
                    <Box
                      key={hex}
                      sx={{
                        width: 11,
                        height: 11,
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: '1px solid rgba(255,255,255,0.28)',
                      }}
                    />
                  ))}
                  {active && <Check size={14} style={{ marginLeft: 3, color: 'var(--brand-primary-text)' }} />}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </Popover>
    </Stack>
  );
}
