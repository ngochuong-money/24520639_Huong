import { Routes, Route } from "react-router";

import MainLayout from "./shared/layouts/MainLayout";
import NotFoundPage from "./shared/components/NotFoundPage";

import FeedPage from "./exercises/exercise-0.2/FeedPage";
import MediaPage from "./exercises/exercise-1.1/MediaPage";
import QAAgentPage from "./exercises/exercise-2.2/QAAgentPage";
import CareerPage from "./exercises/exercise-3.2/CareerPage";

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route index element={<FeedPage />} />
        <Route path="media" element={<MediaPage />} />
        <Route path="qa-agent" element={<QAAgentPage />} />
        <Route path="career" element={<CareerPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
