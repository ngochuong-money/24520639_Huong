import {
  describe,
  expect,
  it,
  vi,
} from "vitest";

import request from "supertest";

vi.mock(
  "../config/firebase.config.js",
  () => ({
    getFirebaseAuth: () => ({
      verifyIdToken: async (token: string) => {
        if (token !== "test-valid-token") {
          throw new Error("Invalid token");
        }

        return {
          uid: "test-user",
          name: "Test User",
        };
      },
    }),
  })
);

import app from "../../../app.js";

const auth = "Bearer test-valid-token";

describe("Media API security", () => {
  it("rejects missing authentication", async () => {
    const response = await request(app)
      .post("/api/v2/media/sign")
      .send({
        mimeType: "image/png",
        size: 1024,
      });

    expect(response.status).toBe(401);
  });

  it("rejects invalid authentication", async () => {
    const response = await request(app)
      .post("/api/v2/media/sign")
      .set(
        "Authorization",
        "Bearer invalid-token"
      )
      .send({
        mimeType: "image/png",
        size: 1024,
      });

    expect(response.status).toBe(401);
  });

  it("rejects invalid MIME types", async () => {
    const response = await request(app)
      .post("/api/v2/media/sign")
      .set("Authorization", auth)
      .send({
        mimeType: "application/pdf",
        size: 1024,
      });

    expect(response.status).toBe(400);
  });

  it("rejects oversized media", async () => {
    const response = await request(app)
      .post("/api/v2/media/sign")
      .set("Authorization", auth)
      .send({
        mimeType: "image/png",
        size: 5 * 1024 * 1024 + 1,
      });

    expect(response.status).toBe(400);
  });

  it("rejects forged image content", async () => {
    const response = await request(app)
      .post("/api/v2/media/avatar")
      .set("Authorization", auth)
      .attach(
        "avatar",
        Buffer.from("Invalid image"),
        {
          filename: "fake.png",
          contentType: "image/png",
        }
      );

    expect(response.status).toBe(400);
  });

  it("rejects oversized avatar files", async () => {
    const response = await request(app)
      .post("/api/v2/media/avatar")
      .set("Authorization", auth)
      .attach(
        "avatar",
        Buffer.alloc(
          5 * 1024 * 1024 + 1
        ),
        {
          filename: "large.png",
          contentType: "image/png",
        }
      );

    expect(response.status).toBe(400);
  });

  it("rejects unauthenticated posts", async () => {
    const response = await request(app)
      .post("/api/v2/posts")
      .send({
        caption: "Test evidence",
      });

    expect(response.status).toBe(401);
  });

  it("rejects forged author UID", async () => {
    const response = await request(app)
      .post("/api/v2/posts")
      .set("Authorization", auth)
      .send({
        caption: "Test evidence",
        authorUid: "another-user",
      });

    expect(response.status).toBe(400);
  });

  it("rejects client verification flags", async () => {
    const response = await request(app)
      .post("/api/v2/posts")
      .set("Authorization", auth)
      .send({
        caption: "Test evidence",
        verified: true,
      });

    expect(response.status).toBe(400);
  });
});
