import { useState } from 'react';
import { Box, IconButton, Popover, Stack, Tooltip, Typography } from '@mui/material';
import { Check, Moon, Palette, Sun } from 'lucide-react';
import { useAppTheme, type PaletteId } from '../theme/themeContext';
import { useI18n } from '../i18n/i18nContext';

const PALETTE_PREVIEWS: { id: PaletteId; swatches: string[] }[] = [
  { id: 'prism', swatches: ['#0b101d', '#e11d48', '#22d3ee', '#fbbf24'] },
  { id: 'marquee', swatches: ['#0e0c17', '#7c3aed', '#2dd4bf', '#f5b731'] },
  { id: 'cyberpunk', swatches: ['#070914', '#ff2a85', '#00e5ff', '#fcee0a'] },
];

export default function ThemeLanguageControls() {
  const { mode, palette, setMode, toggleMode, setPalette } = useAppTheme();
  const { lang, setLang, t } = useI18n();
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const open = Boolean(anchorEl);

  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      {/* Easy-access PT-BR / EN segmented toggle */}
      <Tooltip title={t('langSwitchTooltip')} arrow>
        <Box
          role="group"
          aria-label="Language switcher"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            p: '3px',
            borderRadius: 'var(--radius-pill)',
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
                  border: 'none',
                  cursor: 'pointer',
                  px: 1.15,
                  py: 0.45,
                  borderRadius: 'var(--radius-pill)',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  letterSpacing: '0.04em',
                  lineHeight: 1,
                  transition: 'all 0.18s var(--ease-standard)',
                  backgroundColor: active ? 'var(--brand-primary)' : 'transparent',
                  color: active ? 'var(--brand-primary-fg)' : 'var(--text-secondary)',
                  '&:hover': {
                    color: active ? 'var(--brand-primary-fg)' : 'var(--text-primary)',
                  },
                }}
              >
                {code === 'pt-BR' ? 'PT' : 'EN'}
              </Box>
            );
          })}
        </Box>
      </Tooltip>

      {/* 1-click Dark / Light quick toggle */}
      <Tooltip title={`${t('themeModeLabel')}: ${mode === 'dark' ? t('themeLight') : t('themeDark')}`} arrow>
        <IconButton
          size="small"
          onClick={toggleMode}
          aria-label="Toggle dark and light theme"
          sx={{
            width: 34,
            height: 34,
            borderRadius: 'var(--radius-pill)',
            backgroundColor: 'var(--surface-subblock)',
            border: '1px solid var(--border-structural)',
            color: mode === 'dark' ? 'var(--accent-rating)' : 'var(--brand-secondary)',
            transition: 'all 0.18s var(--ease-standard)',
            '&:hover': {
              backgroundColor: 'var(--surface-subblock-hover)',
              borderColor: 'var(--border-strong)',
            },
          }}
        >
          {mode === 'dark' ? <Sun size={16} strokeWidth={2} /> : <Moon size={16} strokeWidth={2} />}
        </IconButton>
      </Tooltip>

      {/* Palette & Appearance quick popover */}
      <Tooltip title={t('themePaletteLabel')} arrow>
        <IconButton
          size="small"
          onClick={(e) => setAnchorEl(e.currentTarget)}
          aria-label="Choose color palette"
          sx={{
            width: 34,
            height: 34,
            borderRadius: 'var(--radius-pill)',
            backgroundColor: open ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
            border: `1px solid ${open ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
            color: open ? 'var(--brand-primary-text)' : 'var(--text-primary)',
            transition: 'all 0.18s var(--ease-standard)',
            '&:hover': {
              backgroundColor: 'var(--surface-subblock-hover)',
              borderColor: 'var(--border-strong)',
            },
          }}
        >
          <Palette size={16} strokeWidth={1.9} />
        </IconButton>
      </Tooltip>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              p: 2,
              width: 280,
              backgroundColor: 'var(--surface-card)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-elevated)',
              borderRadius: 'var(--radius-lg)',
            },
          },
        }}
      >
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
                  py: 1,
                  px: 1.5,
                  borderRadius: 'var(--radius-sm)',
                  cursor: 'pointer',
                  fontFamily: 'var(--font-sans)',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  border: `1px solid ${active ? 'var(--brand-secondary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-secondary-soft)' : 'var(--surface-subblock)',
                  color: active ? 'var(--brand-secondary)' : 'var(--text-secondary)',
                  transition: 'all 0.16s ease',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  },
                }}
              >
                {m === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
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
                  gap: 1.5,
                  width: '100%',
                  textAlign: 'left',
                  p: 1.25,
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  border: `1px solid ${active ? 'var(--brand-primary-border)' : 'var(--border-structural)'}`,
                  backgroundColor: active ? 'var(--brand-primary-soft)' : 'var(--surface-subblock)',
                  transition: 'all 0.16s ease',
                  '&:hover': {
                    borderColor: 'var(--border-strong)',
                  },
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" sx={{ fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
                    {item.id === 'prism'
                      ? t('palettePrism')
                      : item.id === 'marquee'
                        ? t('paletteMarquee')
                        : t('paletteCyberpunk')}
                  </Typography>
                  <Typography variant="caption" sx={{ color: 'var(--text-secondary)', display: 'block', mt: 0.25 }}>
                    {item.id === 'prism'
                      ? t('palettePrismDesc')
                      : item.id === 'marquee'
                        ? t('paletteMarqueeDesc')
                        : t('paletteCyberpunkDesc')}
                  </Typography>
                </Box>

                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                  {item.swatches.map((hex) => (
                    <Box
                      key={hex}
                      sx={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: '1px solid rgba(255,255,255,0.28)',
                      }}
                    />
                  ))}
                  {active && <Check size={15} style={{ marginLeft: 4, color: 'var(--brand-primary-text)' }} />}
                </Stack>
              </Box>
            );
          })}
        </Stack>
      </Popover>
    </Stack>
  );
}
