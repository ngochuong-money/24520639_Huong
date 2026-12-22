import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  readFile,
} from "node:fs/promises";

import { z } from "zod/v4";

import {
  qaRequestSchema,
} from "./qa.schemas.js";

import {
  runQAAgent,
} from "./qa-agent.js";

import {
  reviewPatch,
} from "./qa-workflow.js";

async function main() {
  const root = path.resolve(
    fileURLToPath(new URL("../../../../", import.meta.url)),
  );

  const baseUrl =
    process.env.MCP_APP_URL ??
    "http://127.0.0.1:5173";

  const origin = new URL(baseUrl);

  if (
    origin.username || origin.password ||
    !["localhost", "127.0.0.1"]
      .includes(origin.hostname) ||
    !["http:", "https:"]
      .includes(origin.protocol)
  ) {
    throw new Error("Invalid QA origin");
  }

  const request = qaRequestSchema.parse({
    route: process.argv[2] ?? "/",

    viewport:
      process.argv[3] ?? "desktop",

    mode:
      process.argv[4] ?? "audit",
  });

  const patchFile = process.argv[5];

  if (patchFile) {
    if (request.mode !== "propose") throw new Error("Patch review requires propose mode");
    const input = z.strictObject({
      file: z.string().max(250),
      original: z.string().min(1).max(4000),
      replacement: z.string().min(1).max(4000),
    }).parse(
      JSON.parse(
        await readFile(patchFile, "utf8"),
      ),
    );

    const result = await reviewPatch(
      root,
      baseUrl,
      request,
      input,
    );

    console.log(
      JSON.stringify(result, null, 2),
    );

    return;
  }

  const result = await runQAAgent(
    root,
    baseUrl,
    request,
  );

  console.log("\n=== S3T Pulse QA Report ===");

  console.table({
    steps: result.steps,
    toolCalls: result.toolCalls,
    stoppedBy: result.stoppedBy,

    unavailable:
      result.unavailable.join(", ") ||
      "None reported",
  });

  console.log(result.summary);

  console.table(
    result.findings.map(finding => ({
      tool: finding.tool,
      status: finding.status,
    })),
  );

  for (const input of result.pendingPatches) {
    if (request.mode === "propose" && process.stdin.isTTY && process.stdout.isTTY) {
      const reviewed = await reviewPatch(root, baseUrl, request, z.strictObject({file:z.string().max(250), original:z.string().min(1).max(4000), replacement:z.string().min(1).max(4000)}).parse(input));
      console.log(JSON.stringify(reviewed, null, 2));
    } else {
      console.log("Agent paused for interactive human approval.");
    }
  }
}

main().catch(() => {
  console.error(
    "QA workflow failed. Inspect local diagnostics.",
  );

  process.exitCode = 1;
});
