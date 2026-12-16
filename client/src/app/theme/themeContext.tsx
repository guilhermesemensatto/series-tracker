import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from 'react';
import { createTheme, ThemeProvider as MuiThemeProvider, type Theme } from '@mui/material/styles';

export type ThemeMode = 'dark' | 'light';
export type PaletteId = 'prism' | 'marquee' | 'cyberpunk';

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
  prism: {
    dark: {
      canvas: '#0b101d',
      card: '#141d31',
      border: '#2c3c60',
      textPrimary: '#f1f5f9',
      textSecondary: '#a1b2cf',
      primary: '#e11d48',
      primaryHover: '#f43f5e',
      secondary: '#22d3ee',
      warning: '#fbbf24',
      success: '#10b981',
      error: '#fb7185',
    },
    light: {
      canvas: '#e5ecf6',
      card: '#ffffff',
      border: '#bacae2',
      textPrimary: '#0f172a',
      textSecondary: '#43536b',
      primary: '#d61f45',
      primaryHover: '#be123c',
      secondary: '#0891b2',
      warning: '#d97706',
      success: '#047857',
      error: '#be123c',
    },
  },
  marquee: {
    dark: {
      canvas: '#0e0c17',
      card: '#181527',
      border: '#352f54',
      textPrimary: '#f5f3ff',
      textSecondary: '#b4aad0',
      primary: '#7c3aed',
      primaryHover: '#8b5cf6',
      secondary: '#2dd4bf',
      warning: '#f5b731',
      success: '#34d399',
      error: '#fb7185',
    },
    light: {
      canvas: '#eae5dd',
      card: '#fffefd',
      border: '#c9c0b1',
      textPrimary: '#1c1829',
      textSecondary: '#534c69',
      primary: '#6d28d9',
      primaryHover: '#5b21b6',
      secondary: '#0f766e',
      warning: '#b7791f',
      success: '#047857',
      error: '#be123c',
    },
  },
  cyberpunk: {
    dark: {
      canvas: '#070914',
      card: '#101426',
      border: '#2b3863',
      textPrimary: '#f4f7ff',
      textSecondary: '#a6b7d9',
      primary: '#df1b73',
      primaryHover: '#ff2a85',
      secondary: '#00e5ff',
      warning: '#fcee0a',
      success: '#00f5a0',
      error: '#ff69a8',
    },
    light: {
      canvas: '#e0e8f5',
      card: '#ffffff',
      border: '#aebfdd',
      textPrimary: '#0b1024',
      textSecondary: '#3f4f6e',
      primary: '#c91464',
      primaryHover: '#a80f52',
      secondary: '#007ea7',
      warning: '#b45309',
      success: '#047857',
      error: '#be125c',
    },
  },
} as const;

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
      fontFamily: "var(--font-sans)",
      h1: { fontFamily: 'var(--font-display)', fontWeight: 800, letterSpacing: '-0.03em' },
      h2: { fontFamily: 'var(--font-display)', fontWeight: 800, letterSpacing: '-0.025em' },
      h3: { fontFamily: 'var(--font-display)', fontWeight: 800, letterSpacing: '-0.02em' },
      h4: { fontFamily: 'var(--font-display)', fontWeight: 800, letterSpacing: '-0.02em' },
      h5: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.015em' },
      h6: { fontFamily: 'var(--font-display)', fontWeight: 700, letterSpacing: '-0.01em' },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
    },
    shape: {
      borderRadius: 12,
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
            borderRadius: 14,
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundColor: 'var(--surface-card)',
            border: '1px solid var(--border-strong)',
            boxShadow: 'var(--shadow-elevated)',
            borderRadius: 18,
          },
        },
      },
      MuiTooltip: {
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
              borderColor: 'var(--brand-secondary)',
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

  const [palette, setPaletteState] = useState<PaletteId>(() => {
    const saved = localStorage.getItem(PALETTE_STORAGE_KEY);
    return saved === 'prism' || saved === 'marquee' || saved === 'cyberpunk' ? saved : 'prism';
  });

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.dataset.palette = palette;
    localStorage.setItem(MODE_STORAGE_KEY, mode);
    localStorage.setItem(PALETTE_STORAGE_KEY, palette);
  }, [mode, palette]);

  const setMode = (next: ThemeMode) => setModeState(next);
  const toggleMode = () => setModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  const setPalette = (next: PaletteId) => setPaletteState(next);
  const togglePalette = () =>
    setPaletteState((prev) => (prev === 'prism' ? 'marquee' : prev === 'marquee' ? 'cyberpunk' : 'prism'));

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
