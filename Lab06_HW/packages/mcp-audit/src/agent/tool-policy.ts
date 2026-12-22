import {
  MAX_TOOL_CALLS,
  MAX_RUNTIME_MS,
} from "./qa.schemas.js";

export const toolPermissions = {
  custom: [
    "scan_env_secrets",
    "audit_wcag_route",
    "propose_a11y_patch",
  ],

  playwright: [
    "browser_navigate",
    "browser_snapshot",
    "browser_console_messages",
    "browser_network_requests",
  ],

  devtools: [
    "list_pages",
    "navigate_page",
    "take_snapshot",
    "list_console_messages",
    "list_network_requests",
    "performance_start_trace",
    "performance_stop_trace",
  ],
} as const;

export type MCPSource =
  keyof typeof toolPermissions;

export function isAllowedTool(
  source: MCPSource,
  name: string,
) {
  const allowed: readonly string[] =
    toolPermissions[source];

  return allowed.includes(name);
}

export function assertLocalUrl(
  value: string,
  baseUrl: string,
) {
  const target = new URL(value);
  const base = new URL(baseUrl);

  if (
    !["http:", "https:"].includes(base.protocol) || !["localhost","127.0.0.1"].includes(base.hostname) || base.username || base.password ||
    target.origin !== base.origin ||
    target.username ||
    target.password
  ) {
    throw new Error("FORBIDDEN_ORIGIN");
  }

  return target.href;
}

export function createExecutionBudget(
  maxCalls = MAX_TOOL_CALLS,
  runtimeMs = MAX_RUNTIME_MS,
) {
  let calls = 0;

  const deadline = Date.now() + runtimeMs;

  return {
    consume() {
      if (Date.now() >= deadline) {
        throw new Error("TIME_LIMIT_REACHED");
      }

      if (calls >= maxCalls) {
        throw new Error("TOOL_LIMIT_REACHED");
      }

      calls++;
    },

    get calls() {
      return calls;
    },

    get remainingMs() {
      return Math.max(
        0,
        deadline - Date.now(),
      );
    },
  };
}

export function redactQAOutput(value: string) {
  return value
    .replace(/Bearer\s+[\w.+/=-]+/gi, "Bearer [REDACTED]")
    .replace(/(?:eyJ[\w-]+\.[\w-]+\.[\w-]+|AIza[\w-]{20,}|ghp_[\w]+|AKIA[A-Z0-9]{16})/g, "[REDACTED]")
    .replace(/((?:password|secret|token|authorization|cookie|api[_-]?key)\s*[:=]\s*)[^\s,;]+/gi, "$1[REDACTED]")
    .replace(/(https?:\/\/[^\s?"\\]+)\?[^\s"\\]+/g, "$1?[REDACTED]");
}
