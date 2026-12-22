import { chromium } from "@playwright/test";
import { createServer } from "node:http";
import path from "node:path";

import {
  createMCPClient,
} from "@ai-sdk/mcp";

import {
  StdioMCPTransport,
} from "@ai-sdk/mcp/mcp-stdio";

import {
  isAllowedTool,
  type MCPSource,
} from "./tool-policy.js";

type MCPClient = Awaited<
  ReturnType<typeof createMCPClient>
>;

interface ConnectedServer {
  source: MCPSource;
  client: MCPClient;
}

export async function connectMCPServers(
  root: string,
  baseUrl: string,
) {
  const origin = new URL(baseUrl);
  const proxy = createServer((_req, res) => res.writeHead(403).end());
  proxy.on("connect", (_req, socket) => socket.destroy());
  await new Promise<void>(resolve => proxy.listen(0, "127.0.0.1", resolve));
  const address = proxy.address();
  if (!address || typeof address === "string") throw new Error("Proxy unavailable");
  const proxyUrl = "http://127.0.0.1:" + address.port;
  const bypass = "<-loopback>," + origin.host;
  const connections: ConnectedServer[] = [];

  const unavailable: string[] = [];

  const configs = [
    {
      source: "custom" as const,

      command: process.execPath,

      args: [
        path.join(
          root,
          "packages/mcp-audit/dist/index.js",
        ),
      ],

      env: {
        MCP_PROJECT_ROOT: root,
        MCP_APP_URL: baseUrl,
        MCP_ALLOW_WRITES: "false",
      },
    },

    {
      source: "playwright" as const,

      command: process.execPath,

      args: [
        path.join(
          root,
          "node_modules/@playwright/mcp/cli.js",
        ),
        "--headless",
        "--isolated",
        "--allowed-origins",
        origin.origin, "--executable-path", chromium.executablePath(), "--proxy-server", proxyUrl, "--proxy-bypass", bypass,
      ],
    },

    {
      source: "devtools" as const,

      command: process.execPath,

      args: [
        path.join(
          root,
          "node_modules/chrome-devtools-mcp/out/Default/gen/src/bin/chrome-devtools-mcp.js",
        ),
        "--headless",
        "--isolated",
        "--no-usage-statistics", "--executablePath", chromium.executablePath(), "--proxyServer", proxyUrl, "--chromeArg=--proxy-bypass-list=" + bypass, "--allowedUrlPattern", origin.origin + "/*",
      ],
    },
  ];

  for (const config of configs) {
    const transport = new StdioMCPTransport({
      command: config.command,
      args: config.args,
      cwd: root,
      ...(config.env ? { env: config.env } : {}),
      stderr: "pipe",
    });

    try {
      const connection = createMCPClient({ transport });
      let timer: ReturnType<typeof setTimeout> | undefined;
      const client = await Promise.race([connection, new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error("MCP_CONNECTION_TIMEOUT")), 15000); })]).finally(() => clearTimeout(timer));

      connections.push({
        source: config.source,
        client,
      });
    } catch {
      await transport.close().catch(
        () => undefined,
      );

      unavailable.push(config.source);
    }
  }

  return {
    connections,
    unavailable,

    async close() {
      proxy.closeAllConnections(); proxy.close();
      await Promise.allSettled(
        connections.map(
          item => item.client.close(),
        ),
      );
    },
  };
}

export async function discoverAllowedTools(
  connections: ConnectedServer[],
) {
  const discovered: string[] = [];

  for (const { source, client } of connections) {
    const result = await client.listTools({options: {timeout: 10000}}).catch(() => undefined);
    if (!result) continue;

    for (const item of result.tools) {
      if (isAllowedTool(source, item.name)) {
        discovered.push(
          `${source}:${item.name}`,
        );
      }
    }
  }

  return discovered;
}
