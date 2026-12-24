import { Router } from "express";
import mongoose from "mongoose";


export function createReadinessRouter(
  prisma?: { $queryRaw: (query: TemplateStringsArray) => PromiseLike<unknown> },
  release?: string,
  pingMongo = async () => {
    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) throw new Error("Unavailable");
    await mongoose.connection.db.admin().ping({ maxTimeMS: 2500 });
  },
) {
  const router = Router();
  const releaseId = release && /^[a-f0-9]{40}$/.test(release) ? release : undefined;
  let inFlight: Promise<unknown> | undefined;
  router.get("/", async (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!prisma) throw new Error("Unavailable");
      if (!inFlight) {
        inFlight = Promise.allSettled([pingMongo(), prisma.$queryRaw`SELECT 1`]).then(results => {
          if (results.some(result => result.status === "rejected")) throw new Error("Unavailable");
        }).finally(() => { inFlight = undefined; });
      }
      await Promise.race([
        inFlight,
        new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("Readiness timeout")), 3000); }),
      ]);
      res.status(200).json({ status: "ready", ...(releaseId ? { release: releaseId } : {}) });
    } catch {
      res.status(503).json({ status: "unavailable" });
    } finally {
      clearTimeout(timer);
    }
  });
  return router;
}
