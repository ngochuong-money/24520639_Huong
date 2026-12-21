import { useEffect } from 'react';
import { getModelContext, type WebMCPClient, type WebMCPContext, type WebMCPTool } from './webmcp.types.js';

let registrationQueue = Promise.resolve();

export function registerWebMCPTools(
  context: WebMCPContext,
  createTools: (signal: AbortSignal) => WebMCPTool[],
) {
  const lifecycle = new AbortController();
  const registered = new Set<string>();
  const ready = registrationQueue = registrationQueue.then(async () => {
    for (const tool of createTools(lifecycle.signal)) {
      if (lifecycle.signal.aborted) break;
      const wrapped: WebMCPTool = {
        ...tool,
        async execute(input, client) {
          const signal = client?.signal
            ? AbortSignal.any([client.signal, lifecycle.signal])
            : lifecycle.signal;
          const execution: WebMCPClient = { signal };
          if (typeof client?.requestUserInteraction === 'function') {
            execution.requestUserInteraction = client.requestUserInteraction.bind(client);
          }
          return tool.execute(input, execution);
        },
      };
      try {
        await context.registerTool(wrapped, { signal: lifecycle.signal });
        registered.add(tool.name);
      } catch {
        // Experimental APIs can reject unsupported registrations.
      }
    }
  }).catch(() => undefined);

  return {
    ready,
    dispose() {
      lifecycle.abort();
      registrationQueue = registrationQueue.then(async () => {
        for (const name of registered) {
          try { await context.unregisterTool?.(name); } catch { /* modern abort already unregisters */ }
        }
        registered.clear();
      });
      return registrationQueue;
    },
  };
}

export function useWebMCP(createTools: (signal: AbortSignal) => WebMCPTool[]) {
  useEffect(() => {
    const context = getModelContext();
    if (!context) return;
    const registration = registerWebMCPTools(context, createTools);
    context.waitForToolsUntil?.(registration.ready);
    return () => { void registration.dispose(); };
  }, [createTools]);
}
