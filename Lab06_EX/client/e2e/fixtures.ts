import type { Page } from "@playwright/test";

export const testPost = {
  _id: "e2e-post-001",
  authorUid: "e2e-user-001",
  authorName: "Test Student",
  caption: "Synthetic evidence feed test.",
  mediaUrl: null,
  verified: false,
  createdAt: "2026-12-13T08:00:00.000Z",
};

const cors = { "Access-Control-Allow-Origin": "http://localhost:5173" };

/** Mocks the feed API: GET returns the given posts, writes are unauthorized. */
export async function mockFeed(page: Page, posts: unknown[] = []) {
  await page.route("**/api/v2/posts", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ status: 200, json: posts, headers: cors });
      return;
    }

    await route.fulfill({ status: 401, json: { error: "Authentication required." }, headers: cors });
  });
}

export const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
