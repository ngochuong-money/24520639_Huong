export interface WebMCPClient {
  signal?: AbortSignal;

  requestUserInteraction?: (
    callback: () => Promise<unknown>,
  ) => Promise<unknown>;
}

export interface WebMCPTool {
  name: string;
  description: string;

  inputSchema: Record<string, unknown>;
  outputSchema?: Record<string, unknown>;

  annotations: {
    readOnlyHint: boolean;
    consequentialHint?: boolean;
    untrustedContentHint?: boolean;
  };

  execute: (
    input: unknown,
    client?: WebMCPClient,
  ) => Promise<unknown>;
}

export interface WebMCPContext {
  registerTool: (
    tool: WebMCPTool,
    options?: {
      signal?: AbortSignal;
    },
  ) => void | Promise<void>;

  waitForToolsUntil?: (promise: Promise<unknown>) => void;
  unregisterTool?: (
    name: string,
  ) => void | Promise<void>;
}

export function getModelContext(): WebMCPContext | null {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return null;
  const modern = (document as Document & { modelContext?: WebMCPContext }).modelContext;
  const legacy = (navigator as Navigator & { modelContext?: WebMCPContext }).modelContext;
  return [modern, legacy].find(context => typeof context?.registerTool === 'function') ?? null;
}
