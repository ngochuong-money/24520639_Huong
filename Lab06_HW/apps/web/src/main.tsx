import { StrictMode } from 'react';

import { createRoot } from 'react-dom/client';

import { BrowserRouter } from 'react-router-dom';

import UIProvider from './contexts/UIProvider';

import App from './App';

import './styles/global.css';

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
        <App />
      </UIProvider>
    </BrowserRouter>
  </StrictMode>,
);
