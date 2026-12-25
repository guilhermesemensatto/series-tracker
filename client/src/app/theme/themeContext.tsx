import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { createTheme, ThemeProvider as MuiThemeProvider, type Theme } from '@mui/material/styles';

export type ThemeMode = 'dark' | 'light';
export type PaletteId = 'atelier' | 'aurora';

type ThemeContextValue = {
  mode: ThemeMode;
  palette: PaletteId;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setPalette: (palette: PaletteId) => void;
  togglePalette: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

const MODE_STORAGE_KEY = 'st_theme_mode';
const PALETTE_STORAGE_KEY = 'st_theme_palette';

const PALETTE_SWATCHES = {
  atelier: {
    dark: {
      canvas: '#111318',
      card: '#1a1e26',
      border: '#2e3646',
      textPrimary: '#f4f2ee',
      textSecondary: '#a7aebc',
      primary: '#e85d4a',
      primaryHover: '#f2705e',
      secondary: '#2ec4b6',
      warning: '#f5b841',
      success: '#3dd68c',
      error: '#f47280',
    },
    light: {
      canvas: '#e9e6df',
      card: '#fdfcfa',
      border: '#cbc5b8',
      textPrimary: '#17191e',
      textSecondary: '#4e5563',
      primary: '#cf4230',
      primaryHover: '#b83525',
      secondary: '#0d8a7e',
      warning: '#c27d08',
      success: '#138a54',
      error: '#c73348',
    },
  },
  aurora: {
    dark: {
      canvas: '#11101b',
      card: '#1b192b',
      border: '#343052',
      textPrimary: '#f5f4fa',
      textSecondary: '#aca6c6',
      primary: '#8b5cf6',
      primaryHover: '#9f7aea',
      secondary: '#22d3ee',
      warning: '#fbbf24',
      success: '#34d399',
      error: '#fb7185',
    },
    light: {
      canvas: '#e6e8f2',
      card: '#ffffff',
      border: '#c2c7dc',
      textPrimary: '#161426',
      textSecondary: '#4e4a69',
      primary: '#6d28d9',
      primaryHover: '#5b21b6',
      secondary: '#0891b2',
      warning: '#b45309',
      success: '#059669',
      error: '#be123c',
    },
  },
} as const;

function resolveStoredPalette(raw: string | null): PaletteId {
  if (raw === 'atelier' || raw === 'aurora') return raw;
  if (raw === 'marquee') return 'aurora';
  return 'atelier';
}

function buildMuiTheme(mode: ThemeMode, palette: PaletteId): Theme {
  const c = PALETTE_SWATCHES[palette][mode];

  return createTheme({
    palette: {
      mode,
      primary: {
        main: c.primary,
        dark: c.primaryHover,
        contrastText: '#ffffff',
      },
      secondary: {
        main: c.secondary,
      },
      warning: {
        main: c.warning,
      },
      success: {
        main: c.success,
      },
      error: {
        main: c.error,
      },
      background: {
        default: c.canvas,
        paper: c.card,
      },
      text: {
        primary: c.textPrimary,
        secondary: c.textSecondary,
      },
      divider: c.border,
    },
    typography: {
      fontFamily: 'var(--font-sans)',
      h1: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.03em' },
      h2: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.025em' },
      h3: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em' },
      h4: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.02em' },
      h5: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.015em' },
      h6: { fontFamily: 'var(--font-display)', fontWeight: 600, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.005em' },
    },
    shape: {
      borderRadius: 10,
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: 'var(--surface-canvas)',
            color: 'var(--text-primary)',
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            backgroundImage: 'none',
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-structural)',
            boxShadow: 'var(--shadow-card)',
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-elevated)',
            borderRadius: 12,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: 'var(--surface-card)',
            backgroundImage: 'none',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-elevated)',
            borderRadius: 16,
          },
        },
      },
      MuiTooltip: {
        defaultProps: {
          disableTouchListener: true,
        },
        styleOverrides: {
          tooltip: {
            backgroundColor: 'var(--surface-subblock)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border-strong)',
            fontSize: '0.75rem',
            fontWeight: 600,
            boxShadow: 'var(--shadow-card)',
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            borderRadius: 10,
            fontWeight: 600,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: 'var(--surface-subblock)',
            borderRadius: 10,
            '& fieldset': {
              borderColor: 'var(--border-structural)',
            },
            '&:hover fieldset': {
              borderColor: 'var(--border-strong)',
            },
            '&.Mui-focused fieldset': {
              borderColor: 'var(--focus-ring-color)',
              borderWidth: '1.5px',
            },
          },
        },
      },
    },
  });
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  const [palette, setPaletteState] = useState<PaletteId>(() =>
    resolveStoredPalette(localStorage.getItem(PALETTE_STORAGE_KEY)),
  );

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.palette = palette;
    localStorage.setItem(MODE_STORAGE_KEY, mode);
    localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  }, [mode, palette]);

  const setMode = (next: ThemeMode) => setModeState(next);
  const toggleMode = () => setModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setPalette = (next: PaletteId) => setPaletteState(next);
  const togglePalette = () => setPaletteState((prev) => (prev === 'atelier' ? 'aurora' : 'atelier'));

  const muiTheme = useMemo(() => buildMuiTheme(mode, palette), [mode, palette]);

  const value = useMemo<ThemeContextValue>(
    () => ({ mode, palette, setMode, toggleMode, setPalette, togglePalette }),
    [mode, palette],
  );

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>{children}</MuiThemeProvider>
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used within AppThemeProvider');
  return ctx;
}
