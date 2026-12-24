import './config/sentry';
import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { BrowserRouter } from 'react-router-dom';

import UIProvider from './contexts/UIProvider';

import AuthProvider from
  './features/auth/AuthProvider';

import App from './App';
import AppErrorBoundary from './components/ui/AppErrorBoundary';
import OfflineProvider from './features/offline/OfflineProvider';
import WebMCPProvider from './features/webmcp/WebMCPProvider';

import './styles/global.css';
import { initializeWebVitals } from './hooks/useWebVitals';
initializeWebVitals();

const rootElement =
  document.getElementById('root');

if (!rootElement) {
  throw new Error(
    'Root element was not found',
  );
}

createRoot(rootElement).render(
  <StrictMode>
    <AppErrorBoundary>
      <BrowserRouter>
      <UIProvider>
        <AuthProvider>
          <WebMCPProvider><OfflineProvider><App /></OfflineProvider></WebMCPProvider>
        </AuthProvider>
      </UIProvider>
      </BrowserRouter>
    </AppErrorBoundary>
  </StrictMode>,
);
