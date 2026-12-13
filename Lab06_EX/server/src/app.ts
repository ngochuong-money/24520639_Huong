import express from "express";
import cors from "cors";
import feedRoutes from "./exercises/exercise-0.2/feed.routes.js";

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  })
);

app.use(express.json());

app.get("/api/v2/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    service: "Lab 6 API",
  });
});

app.use("/api/v2", feedRoutes);

export default app;
