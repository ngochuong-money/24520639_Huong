import express from "express";
import request from "supertest";

import {
  describe,
  expect,
  it,
} from "vitest";

import {
  configureSecurity,
} from "../../apps/api/src/middleware/security.middleware.js";

function createTestApp(
  production = false,
) {
  const app = express();

  configureSecurity(app, {
    production,

    allowedOrigins: [
      production
        ? "https://app.example.test"
        : "http://127.0.0.1:5173",
    ],

    trustProxyHops: 0,

    hstsPreload: false,
  });

  app.get("/test", (_req, res) => {
    res.json({ status: "ok" });
  });

  return app;
}

describe("Security headers", () => {
  it("returns strict CSP and nosniff", async () => {
    const response = await request(
      createTestApp(),
    ).get("/test");

    expect(
      response.headers[
        "content-security-policy"
      ],
    ).toContain("default-src 'none'");

    expect(
      response.headers[
        "x-content-type-options"
      ],
    ).toBe("nosniff");

    expect(
      response.headers["x-powered-by"],
    ).toBeUndefined();
  });

  it("allows configured CORS origin", async () => {
    const response = await request(
      createTestApp(),
    )
      .get("/test")
      .set(
        "Origin",
        "http://127.0.0.1:5173",
      );

    expect(response.status).toBe(200);

    expect(
      response.headers[
        "access-control-allow-origin"
      ],
    ).toBe(
      "http://127.0.0.1:5173",
    );
  });

  it("rejects untrusted origins", async () => {
    const response = await request(
      createTestApp(),
    )
      .get("/test")
      .set(
        "Origin",
        "https://untrusted.example.test",
      );

    expect(response.status).toBe(403);
  });

  it("rejects deceptive origin suffixes", async () => {
    const response = await request(
      createTestApp(),
    )
      .get("/test")
      .set(
        "Origin",
        "http://127.0.0.1:5173.example.test",
      );

    expect(response.status).toBe(403);
  });

  it("rejects insecure production requests", async () => {
    const response = await request(
      createTestApp(true),
    ).get("/test");

    expect(response.status).toBe(400);

    expect(
      response.body.error.code,
    ).toBe("HTTPS_REQUIRED");

    expect(
      response.headers[
        "strict-transport-security"
      ],
    ).toContain("max-age=31536000");
  });
});
