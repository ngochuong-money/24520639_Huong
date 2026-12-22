import { fileURLToPath } from "node:url";
import path from "node:path";
import os from "node:os";

import express from "express";
import { rateLimit } from "express-rate-limit";

import {
  NodeStreamableHTTPServerTransport,
} from "@modelcontextprotocol/node";

import { createAuditServer } from "./server.js";

import {
  rpcSchema,
  isAllowedOrigin,
  verifyBearer,
  validateProtocol,
  isReadOnlyRemoteTool,
} from "./security/http-policy.js";

function parseSet(value: string) {
  return new Set(
    value.split(",")
      .map(item => item.trim())
      .filter(Boolean),
  );
}

const token = process.env.MCP_HTTP_TOKEN;

if (!token || token.length < 32) {
  throw new Error("Invalid MCP_HTTP_TOKEN");
}

const port = Number(process.env.MCP_HTTP_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid port");
const origins = parseSet(
  process.env.MCP_ALLOWED_ORIGINS ?? "http://127.0.0.1:5173,http://localhost:5173",
);

const hosts = parseSet(
  process.env.MCP_ALLOWED_HOSTS ??
  "127.0.0.1:" + port + ",localhost:" + port,
);

const versions = parseSet(
  process.env.MCP_PROTOCOL_VERSIONS ??
  "2025-11-25",
);

if (origins.size === 0) {
  throw new Error("Origin allowlist is required");
}

const app = express();

app.disable("x-powered-by");

let activeRequests = 0;

const MAX_CONCURRENT = 2;
const MAX_REQUEST_MS = 60_000;

app.use("/mcp", (req, res, next) => {
  res.setHeader(
    "Cache-Control",
    "no-store",
  );

  res.setHeader(
    "X-Content-Type-Options",
    "nosniff",
  );

  if (
    !isAllowedOrigin(
      req.headers.origin,
      origins,
    )
  ) {
    res.status(403).json({
      error: "FORBIDDEN_ORIGIN",
    });

    return;
  }

  if (!hosts.has(req.headers.host ?? "")) {
    res.status(403).json({
      error: "FORBIDDEN_HOST",
    });

    return;
  }

  next();
});

app.use(
  "/mcp",
  rateLimit({
    windowMs: 60_000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  }),
);

app.use("/mcp", (req, res, next) => {
  if (
    !verifyBearer(
      req.headers.authorization,
      token,
    )
  ) {
    res.status(401).json({
      error: "UNAUTHORIZED",
    });

    return;
  }

  next();
});

app.post(
  "/mcp",

  express.json({
    limit: "32kb",
    strict: true,
  }),

  async (req, res) => {
    const parsed = rpcSchema.safeParse(
      req.body,
    );

    if (!parsed.success) {
      res.status(400).json({
        jsonrpc: "2.0",
        id: null,

        error: {
          code: -32600,
          message: "Invalid Request",
        },
      });

      return;
    }

    const body = parsed.data;

    if (
      !validateProtocol(
        body,
        req.get("MCP-Protocol-Version"),
        versions,
      )
    ) {
      res.status(400).json({
        jsonrpc: "2.0",
        id: body.id ?? null,

        error: {
          code: -32602,
          message: "Unsupported protocol version",
        },
      });

      return;
    }

    if (
      body.method === "tools/call" &&
      !isReadOnlyRemoteTool(
        body.params?.name,
      )
    ) {
      res.status(403).json({
        error: "TOOL_FORBIDDEN",
      });

      return;
    }

    if (activeRequests >= MAX_CONCURRENT) {
      res.status(503).json({
        error: "SERVER_BUSY",
      });

      return;
    }

    activeRequests++;
    const controller = new AbortController();

    const server = createAuditServer({
      root: path.resolve(
        fileURLToPath(new URL("../../../", import.meta.url)),
      ),

      baseUrl:
        process.env.MCP_APP_URL ??
        "http://127.0.0.1:5173",

      approvalDirectory: path.join(
        os.homedir(),
        ".s3t-mcp-approvals",
      ),

      allowWrites: false,

      remoteReadOnly: true, signal: controller.signal,
    });

    const transport =
      new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });

    let cleaned = false;

    async function cleanup() {
      if (cleaned) return;

      cleaned = true;
      controller.abort();

      clearTimeout(timer);

      try {
        await server.close();
      } finally {
        activeRequests--;
      }
    }

    const timer = setTimeout(() => {
      if (!res.headersSent) {
        res.status(504).json({
          error: "EXECUTION_TIMEOUT",
        });
      } else {
        res.destroy();
      }

      controller.abort();
    }, MAX_REQUEST_MS);

    res.once("close", () => {
      controller.abort();
    });

    try {
      await server.connect(transport);

      await transport.handleRequest(
        req,
        res,
        body,
      );
    } catch {
      console.error(
        "[MCP] Remote request failed",
      );

      if (!res.headersSent) {
        res.status(500).json({
          error: "INTERNAL_ERROR",
        });
      }
    } finally {
      await cleanup();
    }
  },
);

app.use((error: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => { if (res.headersSent) { next(error); return; } res.status(400).json({error:"INVALID_REQUEST"}); });
app.all("/mcp", (_req, res) => {
  res.setHeader("Allow", "POST");

  res.status(405).end();
});



const host =
  process.env.MCP_HTTP_HOST ??
  "127.0.0.1";

if (!["127.0.0.1","localhost","::1"].includes(host)) throw new Error("Bind to loopback behind trusted HTTPS proxy");
const httpServer = app.listen(
  port,
  host,
  () => {
    console.error(
      `[MCP] HTTP listening on ${host}:${port}`,
    );
  },
);

httpServer.requestTimeout = 60_000;
httpServer.headersTimeout = 10_000;
