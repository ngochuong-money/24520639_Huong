import express from "express";
import cors from "cors";

import mediaRoutes from "./exercises/exercise-1.2/routes/media.routes.js";

import postRoutes from "./exercises/exercise-1.2/routes/post.routes.js";

import {
  errorHandler,
} from "./exercises/exercise-1.2/middleware/errorHandler.js";

const app = express();

app.disable("x-powered-by");

app.use(
  cors({
    origin:
      process.env.CLIENT_ORIGIN ??
      "http://localhost:5173",
  })
);

app.use(
  express.json({
    limit: "32kb",
  })
);

app.get("/api/v2/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Lab 6 API",
  });
});

app.use("/api/v2", mediaRoutes);
app.use("/api/v2", postRoutes);

app.use((_req, res) => {
  res.status(404).json({
    error: "Endpoint not found.",
  });
});

app.use(errorHandler);

export default app;
