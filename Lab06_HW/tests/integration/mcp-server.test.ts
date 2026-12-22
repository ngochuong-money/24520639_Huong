import path from "node:path";

import {
  Client,
} from "@modelcontextprotocol/client";

import {
  StdioClientTransport,
} from "@modelcontextprotocol/client/stdio";

import {
  beforeAll,
  afterAll,
  describe,
  expect,
  it,
} from "vitest";

const client = new Client({
  name: "s3t-mcp-integration-test",
  version: "1.0.0",
});

beforeAll(async () => {
  const transport =
    new StdioClientTransport({
      command: process.execPath,

      args: [
        path.resolve(
          "packages/mcp-audit/dist/index.js",
        ),
      ],

      env: {
        MCP_PROJECT_ROOT: process.cwd(),

        MCP_APP_URL:
          "http://127.0.0.1:5173",

        MCP_ALLOW_WRITES: "false",
      },
    });

  await client.connect(transport);
});

afterAll(async () => {
  await client.close();
});

describe("Custom MCP JSON-RPC", () => {
  it("discovers all required tools", async () => {
    const result =
      await client.listTools();

    expect(
      result.tools.map(tool => tool.name),
    ).toEqual(
      expect.arrayContaining([
        "scan_env_secrets",
        "audit_wcag_route",
        "propose_a11y_patch",
      ]),
    );
  });

  it("returns structured scan results", async () => {
    const result =
      await client.callTool({
        name: "scan_env_secrets",

        arguments: {
          scope: "frontend",
        },
      });

    expect(result.isError)
      .not.toBe(true);

    expect(result.structuredContent)
      .toMatchObject({
        scannedFiles: expect.any(Number),

        findings: expect.any(Array),
      });
  });

  it("rejects malformed input", async () => {
    const result =
      await client.callTool({
        name: "scan_env_secrets",

        arguments: {
          scope: "../../",
        },
      });

    expect(result.isError).toBe(true);
  });

  it("remains usable after a tool error", async () => {
    const result =
      await client.listTools();

    expect(result.tools.length)
      .toBeGreaterThanOrEqual(3);
  });

  it("prevents unauthorized modifications", async () => {
    const result =
      await client.callTool({
        name: "propose_a11y_patch",

        arguments: {
          action: "apply",

          proposalId:
            "00000000-0000-4000-8000-000000000001",
        },
      });

    expect(result.isError).toBe(true);
  });
});

import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { auditWcagRoute } from "../../packages/mcp-audit/src/tools/audit-wcag-route.js";

it("detects isolated accessibility defects and closes the browser", async () => {
  const fixture = await readFile("tests/fixtures/mcp-audit/accessibility.html", "utf8");
  const http = createServer((_req, res) => {
    res.writeHead(200, { "Content-Type": "text/html" }).end(fixture);
  });
  await new Promise<void>(resolve => http.listen(0, "127.0.0.1", resolve));
  try {
    const address = http.address();
    if (!address || typeof address === "string") throw new Error("No fixture port");
    const result = await auditWcagRoute(`http://127.0.0.1:${address.port}`, { route: "/accessibility.html", viewport: "desktop" });
    expect(result.violations.map(v => v.id)).toEqual(expect.arrayContaining(["button-name", "label", "image-alt"]));
    await expect(auditWcagRoute("https://example.com", { route: "/", viewport: "desktop" })).rejects.toMatchObject({code:"FORBIDDEN_ORIGIN"});
  } finally {
    await new Promise<void>(resolve => http.close(() => resolve()));
  }
}, 60000);

it("rejects untrusted HTTP origins and credentials", async () => {
  const { spawn } = await import("node:child_process");
  const listener = createServer();
  await new Promise<void>(resolve => listener.listen(0, "127.0.0.1", resolve));
  const address = listener.address();
  if (!address || typeof address === "string") throw new Error("No HTTP port");
  const { port } = address;
  await new Promise<void>(resolve => listener.close(() => resolve()));
  const token = "synthetic-http-test-token-000000000";
  const child = spawn(process.execPath, ["packages/mcp-audit/dist/http.js"], {
    env: { MCP_HTTP_PORT: String(port), MCP_HTTP_TOKEN: token, ...(process.env.SystemRoot ? { SystemRoot: process.env.SystemRoot } : {}) },
    stdio: ["ignore", "ignore", "pipe"],
  });
  try {
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error("HTTP startup timeout")), 10000);
      child.stderr.on("data", (chunk: Buffer) => {
        if (chunk.toString().includes("HTTP listening")) { clearTimeout(timeout); resolve(); }
      });
      child.once("exit", () => { clearTimeout(timeout); reject(new Error("HTTP exited")); });
    });
    const url = `http://127.0.0.1:${port}/mcp`;
    expect((await fetch(url, {method:"POST", headers:{Origin:"https://example.com", Authorization:`Bearer ${token}`}})).status).toBe(403);
    expect((await fetch(url, {method:"POST"})).status).toBe(403);
    expect((await fetch(url, {method:"POST", headers:{Origin:"http://127.0.0.1:5173"}})).status).toBe(401);
    const response = await fetch(url, {method:"POST", headers:{Origin:"http://127.0.0.1:5173", Authorization:`Bearer ${token}`, "Content-Type":"application/json", Accept:"application/json, text/event-stream"}, body:JSON.stringify({jsonrpc:"2.0",id:1,method:"initialize",params:{protocolVersion:"2025-11-25",capabilities:{},clientInfo:{name:"test",version:"1"}}})});
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({jsonrpc:"2.0",id:1,result:{serverInfo:{name:"s3t-pulse-audit"}}});
  } finally {
    if (child.exitCode === null) { const exited = new Promise<void>(resolve => child.once("exit", () => resolve())); child.kill(); await exited; }
  }
});


it("closes the browser when a local route fails", async () => {
  const { chromium } = await import("@playwright/test");
  const { vi } = await import("vitest");
  const browser = await chromium.launch({headless:true});
  const close = vi.spyOn(browser, "close");
  const launch = vi.spyOn(chromium, "launch").mockResolvedValue(browser);
  const http = createServer((_req, res) => res.writeHead(404).end());
  await new Promise<void>(resolve => http.listen(0, "127.0.0.1", resolve));
  try {
    const address = http.address();
    if (!address || typeof address === "string") throw new Error("No fixture port");
    await expect(auditWcagRoute(`http://127.0.0.1:${address.port}`, {route:"/missing", viewport:"desktop"})).rejects.toMatchObject({code:"ROUTE_UNAVAILABLE"});
    expect(close).toHaveBeenCalledOnce();
    expect(browser.isConnected()).toBe(false);
  } finally {
    launch.mockRestore();
    if (browser.isConnected()) await browser.close();
    await new Promise<void>(resolve => http.close(() => resolve()));
  }
});
