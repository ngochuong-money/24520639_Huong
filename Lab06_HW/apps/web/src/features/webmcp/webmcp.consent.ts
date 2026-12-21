import type {
  WebMCPClient,
} from "./webmcp.types.js";

import {
  ToolError,
} from "./webmcp.tools.js";

export interface ConsentRequest {
  title: string;
  description: string;
  content: string;
}

export type ConfirmAction = (
  request: ConsentRequest,
  signal?: AbortSignal,
) => Promise<boolean>;

export async function requireUserConsent(
  client: WebMCPClient | undefined,

  request: ConsentRequest,

  confirm: ConfirmAction,
) {
  if (
    typeof client?.requestUserInteraction !==
    "function"
  ) {
    throw new ToolError(
      "CONSENT_UNAVAILABLE",
      "This browser does not support the required consent API",
    );
  }

  client.signal?.throwIfAborted();

  const interaction = new AbortController();
  const signal = client.signal
    ? AbortSignal.any([client.signal, interaction.signal])
    : interaction.signal;
  let approval: Promise<boolean> | undefined;
  let approved = false;

  try {
    const outcome = await client.requestUserInteraction(async () => {
      signal.throwIfAborted();
      approval ??= confirm(request, signal).then(result => {
        approved = result;
        return result;
      });
      return approval;
    });
    client.signal?.throwIfAborted();
    if (outcome === false) approved = false;
  } catch {
    throw new ToolError("CONSENT_FAILED", "User interaction failed");
  } finally {
    interaction.abort();
  }

  client.signal?.throwIfAborted();
  if (!approval || !approved) {
    throw new ToolError(
      "CONSENT_DENIED",
      "The action was not approved",
    );
  }
}
