import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import Skeleton from './components/Skeleton.jsx'
import WorkspaceLayout from './components/WorkspaceLayout.jsx'
import WorkspaceSkeleton from './components/WorkspaceSkeleton.jsx'

const WorkspacePage = lazy(() => import('./pages/WorkspacePage.jsx'))
const EvidencePage = lazy(() => import('./pages/EvidencePage.jsx'))
const ReelsPage = lazy(() => import('./pages/ReelsPage.jsx'))
const WorkspaceNotFound = lazy(() => import('./pages/WorkspaceNotFound.jsx'))
const GalleryPage = lazy(() => import('./features/gallery/GalleryPage.jsx'))
const DeckPage = lazy(() => import('./features/deck/DeckPage.jsx'))

export default function App() {
  return (
    <Routes>
      <Route element={<WorkspaceLayout />}>
        <Route
          index
          element={
            <Suspense fallback={<WorkspaceSkeleton />}>
              <EvidencePage />
            </Suspense>
          }
        />
        <Route
          path="reels"
          element={
            <Suspense fallback={<WorkspaceSkeleton />}>
              <ReelsPage />
            </Suspense>
          }
        />
        <Route
          path="chat"
          element={
            <Suspense fallback={<WorkspaceSkeleton />}>
              <WorkspacePage section="chat" />
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <Suspense fallback={<WorkspaceSkeleton />}>
              <WorkspaceNotFound />
            </Suspense>
          }
        />
      </Route>

      <Route element={<AppLayout />}>
        <Route
          path="gallery"
          element={
            <Suspense fallback={<Skeleton variant="gallery" />}>
              <GalleryPage />
            </Suspense>
          }
        />
        <Route
          path="deck"
          element={
            <Suspense fallback={<Skeleton variant="deck" />}>
              <DeckPage />
            </Suspense>
          }
        />
      </Route>
    </Routes>
  )
}
