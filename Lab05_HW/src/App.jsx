import { lazy } from 'react';

import {
  Routes,
  Route,
  Navigate,
} from 'react-router';

import AppLayout from './layouts/AppLayout.jsx';

const EvidencePage = lazy(
  () => import('./pages/EvidencePage.jsx')
);

const CopilotPage = lazy(
  () => import('./pages/CopilotPage.jsx')
);

const ChatPage = lazy(
  () => import('./pages/ChatPage.jsx')
);

const NotFoundPage = lazy(
  () => import('./pages/NotFoundPage.jsx')
);

export default function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route
          index
          element={<Navigate to="/reels" replace />}
        />

        <Route
          path="reels"
          element={<EvidencePage />}
        />

        <Route
          path="copilot"
          element={<CopilotPage />}
        />

        <Route
          path="chat"
          element={<ChatPage />}
        />

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}
