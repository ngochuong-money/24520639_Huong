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
  './features/justice/pages/ReelsPage';

import DossiersPage from
  './features/justice/pages/DossiersPage';

import DossierDetailPage from
  './features/justice/pages/DossierDetailPage';

import FootballPage from
  './features/football/pages/FootballPage';

import StandingsPage from
  './features/football/pages/StandingsPage';

import ReactionsPage from
  './features/football/pages/ReactionsPage';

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
            element={<ReactionsPage />}
          />
        </Route>

        <Route
          path="*"
          element={<NotFoundPage />}
        />
      </Route>
    </Routes>
  );
}
