import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import './styles/tokens.css';
import './app/layout/styles.css';
import 'react-toastify/dist/ReactToastify.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { store, StoreContext } from './lib/stores/stores.ts';
import { AppThemeProvider } from './app/theme/themeContext.tsx';
import { I18nProvider } from './app/i18n/i18nContext.tsx';
import AppRoot from './app/layout/AppRoot.tsx';

const queryClient = new QueryClient();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreContext.Provider value={store}>
      <QueryClientProvider client={queryClient}>
        <AppThemeProvider>
          <I18nProvider>
            <AppRoot />
          </I18nProvider>
        </AppThemeProvider>
      </QueryClientProvider>
    </StoreContext.Provider>
  </StrictMode>,
);
