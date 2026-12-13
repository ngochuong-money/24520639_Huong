import { serveStdio } from "@modelcontextprotocol/server/stdio";

import { createServer } from "./exercise-2.1/server.js";

// stdout carries MCP JSON-RPC only; every log line goes to stderr.
try {
  console.error("[MCP] Lab 6 Developer Audit Server starting.");

  serveStdio(createServer);
} catch {
  console.error("[MCP] Unable to start audit server.");

  process.exitCode = 1;
}
