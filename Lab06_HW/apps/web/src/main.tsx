import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { BrowserRouter } from 'react-router-dom';

import UIProvider from './contexts/UIProvider';

import AuthProvider from
  './features/auth/AuthProvider';

import App from './App';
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
    <BrowserRouter>
      <UIProvider>
        <AuthProvider>
          <WebMCPProvider><OfflineProvider><App /></OfflineProvider></WebMCPProvider>
        </AuthProvider>
      </UIProvider>
    </BrowserRouter>
  </StrictMode>,
);
