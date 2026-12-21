import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/auth.context';
import { createReadOnlyTools } from './webmcp.readonly';
import { createAppealTool } from './webmcp.mutations';
import { appealResponseSchema } from '@s3t/shared';
import { authenticatedRequest, getCurrentFirebaseUser } from '../auth/auth.service';
import { useWebMCP } from './useWebMCP';
import type { ConsentRequest, ConfirmAction } from './webmcp.consent';
import ConsentDialog from './ConsentDialog';

interface PendingConsent {
  request: ConsentRequest;
  resolve: (approved: boolean) => void;
}

function Workspace({ children, firebaseUid }: { children: ReactNode; firebaseUid: string | null }) {
  const [pending, setPending] = useState<PendingConsent | null>(null);
  const pendingRef = useRef<PendingConsent | null>(null);

  const decide = useCallback((approved: boolean) => {
    const current = pendingRef.current;
    pendingRef.current = null;
    setPending(null);
    current?.resolve(approved);
  }, []);

  const confirm: ConfirmAction = useCallback((request, signal) => {
    if (pendingRef.current || signal?.aborted) return Promise.resolve(false);
    return new Promise<boolean>(resolve => {
      const cancel = () => decide(false);
      const item: PendingConsent = {
        request,
        resolve(approved) {
          signal?.removeEventListener('abort', cancel);
          resolve(approved);
        },
      };
      pendingRef.current = item;
      setPending(item);
      signal?.addEventListener('abort', cancel, { once: true });
      if (signal?.aborted) cancel();
    });
  }, [decide]);

  useEffect(() => () => {
    const current = pendingRef.current;
    pendingRef.current = null;
    current?.resolve(false);
  }, []);

  const factory = useCallback((signal: AbortSignal) => {
    const tools = createReadOnlyTools();
        if (firebaseUid) tools.push(createAppealTool(confirm, firebaseUid, signal, {
      activeUid: () => getCurrentFirebaseUser().uid,
      saveDraft(input, expectedUid, requestSignal) {
        const user = getCurrentFirebaseUser();
        if (user.uid !== expectedUid) throw new Error('Account changed');
        return authenticatedRequest(user, '/appeals/drafts', appealResponseSchema, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
          signal: requestSignal,
        });
      },
    }));
    return tools;
  }, [firebaseUid, confirm]);

  useWebMCP(factory);

  return <>
    {children}
    {pending && <ConsentDialog request={pending.request} onDecision={decide} />}
  </>;
}

export default function WebMCPProvider({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const uid = auth.status === 'authenticated' ? auth.firebaseUid : null;
  return <Workspace key={uid ?? 'guest'} firebaseUid={uid}>{children}</Workspace>;
}
