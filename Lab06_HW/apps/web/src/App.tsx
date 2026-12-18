import {
  Route,
  Routes,
} from 'react-router-dom';

import RootLayout from './layouts/RootLayout';

import HomePage from './pages/HomePage';

import NotFoundPage from './pages/NotFoundPage';

import JusticePage from
  './features/justice/pages/JusticePage';

import ReelsPage from
  './features/civic/pages/ReelsPage';

import DossiersPage from
  './features/civic/pages/DossiersPage';

import DossierDetailPage from
  './features/civic/pages/DossierDetailPage';

import FootballPage from
  './features/football/pages/FootballPage';

import StandingsPage from
  './features/football/pages/StandingsPage';

import FanReactionsPage from './features/football/pages/FanReactionsPage';
import MatchesPage from './features/football/pages/MatchesPage';

import AuthPage from './features/auth/AuthPage';
import RequireAuth from './features/auth/RequireAuth';
import ProfilePage from './features/auth/ProfilePage';
import AuditPage from './features/admin/AuditPage';

import MediaUploadPage from './features/media/MediaUploadPage';

export default function App() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route
          index
          element={<HomePage />}
        />

        <Route path="justice">
          <Route
            index
            element={<JusticePage />}
          />

          <Route
            path="reels"
            element={<ReelsPage />}
          />

          <Route
            path="dossiers"
            element={<DossiersPage />}
          />
        </Route>

        <Route
          path="dossier/:id"
          element={<DossierDetailPage />}
        />

        <Route path="football">
          <Route path="matches" element={<MatchesPage />} />
          <Route
            index
            element={<FootballPage />}
          />

          <Route
            path="standings"
            element={<StandingsPage />}
          />

          <Route
            path="reactions"
            element={<FanReactionsPage />}
          />
        </Route>

        <Route path="login" element={<AuthPage key="login" mode="login" />} />
        <Route path="register" element={<AuthPage key="register" mode="register" />} />
        <Route element={<RequireAuth />}>
          <Route path="profile" element={<ProfilePage />} />
          <Route path="media" element={<MediaUploadPage />} />
        </Route>
        <Route element={<RequireAuth roles={['MODERATOR', 'ADMIN']} />}>
          <Route path="admin/audit" element={<AuditPage />} />
        </Route>
        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}
