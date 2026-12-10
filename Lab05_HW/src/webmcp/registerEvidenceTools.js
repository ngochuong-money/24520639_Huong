import { createAppealTool } from './appealTool.js';
import { createEvidenceTools } from './evidenceTools.js';

const contexts = new WeakMap();
export function getModelContext() {
  return [globalThis.document?.modelContext, globalThis.navigator?.modelContext]
    .find(context => typeof context?.registerTool === 'function') ?? null;
}

export function registerEvidenceTools(context = getModelContext(), { requestConsent } = {}) {
  if (typeof context?.registerTool !== 'function') {
    return { supported: false, ready: Promise.resolve(false), dispose() {} };
  }
  let slot = contexts.get(context);
  if (!slot) {
    slot = { current: null, tail: null };
    contexts.set(context, slot);
  }
  if (!slot.current) {
    const controller = new AbortController();
    const owned = new Set();
    const remove = name => {
      if (typeof context.unregisterTool === 'function') context.unregisterTool(name);
    };
    const owner = { references: 0, controller, ready: null, dispose() {
      controller.abort();
      for (const name of owned) remove(name);
      owned.clear();
    } };
    slot.current = owner;
    async function register() {
      try {
        const tools = createEvidenceTools(controller.signal);
        if (typeof requestConsent === 'function') tools.push(createAppealTool({ requestConsent, lifecycleSignal: controller.signal }));
        for (const tool of tools) {
          if (controller.signal.aborted) return false;
          await context.registerTool(tool, { signal: controller.signal });
          if (controller.signal.aborted) {
            remove(tool.name);
            return false;
          }
          owned.add(tool.name);
        }
        return true;
      } catch (error) {
        owner.dispose();
        if (controller.signal.aborted && error?.name === 'AbortError') return false;
        throw error;
      }
    }
    // Wait for pending legacy registrations to settle and clean up before reuse.
    owner.ready = slot.tail ? slot.tail.then(register) : register();
    slot.tail = owner.ready.catch(() => false);
    context.waitForToolsUntil?.(owner.ready);
  }
  const owner = slot.current;
  owner.references += 1;
  let released = false;
  return {
    supported: true,
    ready: owner.ready,
    dispose() {
      if (released) return;
      released = true;
      owner.references -= 1;
      if (owner.references === 0) {
        owner.dispose();
        if (slot.current === owner) slot.current = null;
      }
    },
  };
}
