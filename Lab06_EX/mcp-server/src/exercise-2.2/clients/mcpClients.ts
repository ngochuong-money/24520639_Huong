import { createMCPClient } from "@ai-sdk/mcp";

import { Experimental_StdioMCPTransport } from "@ai-sdk/mcp/mcp-stdio";

import path from "node:path";

import { fileURLToPath } from "node:url";

// src|dist/exercise-2.2/clients -> mcp-server
const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");

// Bin paths verified from each installed package.json "bin" field.
const PLAYWRIGHT_MCP = "node_modules/@playwright/mcp/cli.js";
const CHROME_DEVTOOLS_MCP = "node_modules/chrome-devtools-mcp/out/Default/gen/src/bin/chrome-devtools-mcp.js";

// Subprocesses get no API keys or storage credentials.
const ALLOWED_ENV = ["PATH", "Path", "SystemRoot", "SYSTEMROOT", "TEMP", "TMP", "USERPROFILE", "HOME", "LOCALAPPDATA", "APPDATA", "PROGRAMFILES", "ProgramFiles"];

function childEnvironment() {
  const env: Record<string, string> = {};

  for (const key of ALLOWED_ENV) {
    const value = process.env[key];

    if (value !== undefined) {
      env[key] = value;
    }
  }

  return env;
}

function connect(args: string[]) {
  // node executable directly: avoids spawning .cmd shims on Windows.
  return createMCPClient({
    transport: new Experimental_StdioMCPTransport({
      command: process.execPath,
      args,
      cwd: packageRoot,
      env: childEnvironment(),
    }),
  });
}

export async function connectQAClients() {
  const clients: Awaited<ReturnType<typeof connect>>[] = [];

  const track = async (args: string[]) => {
    const client = await connect(args);
    clients.push(client);
    return client;
  };

  const close = async () => {
    await Promise.allSettled(clients.map((client) => client.close()));
  };

  try {
    const audit = await track(["dist/index.js"]);

    // Isolated, headless browsers: never the developer's personal profile.
    const playwright = await track([PLAYWRIGHT_MCP, "--isolated", "--headless"]);

    const devtools = await track([CHROME_DEVTOOLS_MCP, "--isolated", "--headless"]);

    return { audit, playwright, devtools, close };
  } catch (error) {
    await close();
    throw error;
  }
}

export type QAClients = Awaited<ReturnType<typeof connectQAClients>>;
