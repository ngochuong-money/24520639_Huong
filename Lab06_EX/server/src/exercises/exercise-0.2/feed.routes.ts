import { Router } from "express";

const router = Router();

// History contract only; persistence is added in Exercise 1.2.
router.get("/posts", (_req, res) => {
  res.status(200).json([]);
});

export default router;
