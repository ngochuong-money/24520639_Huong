import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

import {
  createServer,
} from "node:http";

import {
  timingSafeEqual,
} from "node:crypto";

import {
  NodeStreamableHTTPServerTransport,
} from "@modelcontextprotocol/node";

import {
  createAuditServer,
} from "./server.js";

const token = process.env.MCP_HTTP_TOKEN;

if (!token || token.length < 32) {
  throw new Error(
    "A strong MCP_HTTP_TOKEN is required",
  );
}

const port = Number(process.env.MCP_HTTP_PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid MCP HTTP port");
const allowedOrigins = new Set([
  "http://localhost:5173",
  "http://127.0.0.1:5173",
]);

function authorized(
  header: string | undefined,
) {
  const expected = Buffer.from(
    `Bearer ${token}`,
  );

  const received = Buffer.from(
    header ?? "",
  );

  return (
    expected.length === received.length &&
    timingSafeEqual(expected, received)
  );
}

const httpServer = createServer(
  async (req, res) => {
    const origin = req.headers.origin;

    if (
      origin &&
      !allowedOrigins.has(origin)
    ) {
      res.writeHead(403).end();
      return;
    }

    if (
      ![
        `localhost:${port}`,
        `127.0.0.1:${port}`,
      ].includes(req.headers.host ?? "")
    ) {
      res.writeHead(403).end();
      return;
    }

    if (!authorized(
      req.headers.authorization,
    )) {
      res.writeHead(401).end();
      return;
    }

    if (req.url !== "/mcp") {
      res.writeHead(404).end();
      return;
    }

    if (req.method !== "POST") {
      res.writeHead(
        405,
        { Allow: "POST" },
      ).end();

      return;
    }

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
    });

    const transport =
      new NodeStreamableHTTPServerTransport({
        sessionIdGenerator: undefined,
        enableJsonResponse: true,
      });

    res.once("close", () => {
      void server.close().catch(
        () => undefined,
      );
    });

    try {
      await server.connect(transport);

      await transport.handleRequest(
        req,
        res,
      );
    } catch {
      console.error(
        "[MCP] HTTP request failed",
      );

      if (!res.headersSent) {
        res.writeHead(500).end();
      }
    }
  },
);

httpServer.requestTimeout = 60_000;
httpServer.headersTimeout = 10_000;

httpServer.listen(
  port,
  "127.0.0.1",

  () => {
    console.error(
      `[MCP] HTTP listening on 127.0.0.1:${port}`,
    );
  },
);
