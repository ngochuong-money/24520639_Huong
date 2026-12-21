import { appealResponseSchema, type createAppealSchema } from '@s3t/shared';
import type { z } from 'zod';
import { defineTool, ToolError } from './webmcp.tools.js';
import { appealSchema } from './webmcp.schemas.js';
import { requireUserConsent, type ConfirmAction } from './webmcp.consent.js';

export interface AppealDependencies {
  activeUid: () => string;
  saveDraft: (input: z.infer<typeof createAppealSchema>, expectedUid: string, signal: AbortSignal) => Promise<z.infer<typeof appealResponseSchema>>;
}

export function createAppealTool(
  confirm: ConfirmAction,
  expectedFirebaseUid: string,
  lifecycleSignal: AbortSignal,
  dependencies: AppealDependencies,
) {
  let running = false;
  return defineTool({
    name: 'draftCommunityAppeal',
    description: 'Save a private community appeal draft after explicit user approval. The draft stays private.',
    input: appealSchema,
    output: appealResponseSchema,
    readOnly: false,
    async handler(input, client) {
      if (running) throw new ToolError('ACTION_IN_PROGRESS', 'Another appeal action is awaiting completion');
      running = true;
      try {
        if (dependencies.activeUid() !== expectedFirebaseUid) {
          throw new ToolError('ACCOUNT_CHANGED', 'The active account has changed');
        }
        const signal = client?.signal
          ? AbortSignal.any([client.signal, lifecycleSignal])
          : lifecycleSignal;
        signal.throwIfAborted();
        const clientRequestId = crypto.randomUUID();
        const consentClient = client?.requestUserInteraction
          ? { signal, requestUserInteraction: client.requestUserInteraction.bind(client) }
          : undefined;
        await requireUserConsent(consentClient, {
          title: 'Approve community appeal',
          description: 'Save the following content as a private draft?',
          content: input.title + '\n\n' + input.message,
        }, confirm);
        signal.throwIfAborted();
        if (dependencies.activeUid() !== expectedFirebaseUid) {
          throw new ToolError('ACCOUNT_CHANGED', 'The active account has changed');
        }
        return await dependencies.saveDraft({ ...input, clientRequestId }, expectedFirebaseUid, signal);
      } finally {
        running = false;
      }
    },
  });
}
