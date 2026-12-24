import express from "express";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { createReadinessRouter } from "../../apps/api/src/routes/readiness.routes.js";

it("returns unavailable when dependency configuration is missing", async () => {
  const app=express();
  app.use("/ready",createReadinessRouter());
  const response=await request(app).get("/ready");
  expect(response.status).toBe(503);
  expect(response.body).toEqual({status:"unavailable"});
});

it("returns the verified release only when both dependency probes succeed", async () => {
  const app=express();
  const release="a".repeat(40);
  const prisma={ $queryRaw: vi.fn(async () => [{value:1}]) };
  const mongo=vi.fn(async () => undefined);
  app.use("/ready",createReadinessRouter(prisma,release,mongo));
  const response=await request(app).get("/ready");
  expect(response.status).toBe(200);
  expect(response.body).toEqual({status:"ready",release});
  expect(response.headers["cache-control"]).toBe("no-store");
  expect(mongo).toHaveBeenCalledOnce();
  expect(prisma.$queryRaw).toHaveBeenCalledOnce();
});

it("hides dependency error details", async () => {
  const app=express();
  app.use("/ready",createReadinessRouter({$queryRaw:vi.fn(async () => {throw new Error("synthetic-private-detail")})},undefined,async()=>undefined));
  const response=await request(app).get("/ready");
  expect(response.status).toBe(503);
  expect(response.text).not.toContain("synthetic-private-detail");
});
