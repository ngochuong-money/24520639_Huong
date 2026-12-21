import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import os from "node:os";

import {
  StdioServerTransport,
} from "@modelcontextprotocol/server/stdio";

import {
  createAuditServer,
} from "./server.js";

async function main() {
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

    allowWrites:
      process.env.MCP_ALLOW_WRITES === "true",
  });

  const transport =
    new StdioServerTransport();

  await server.connect(transport);

  console.error(
    "[MCP] S3T Pulse audit server started",
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) main().catch(() => {
  console.error(
    "[MCP] Server initialization failed",
  );

  process.exitCode = 1;
});

export * from "./config/agent.config.js";
export * from "./contracts/tool.schema.js";
export * from "./server.js";
