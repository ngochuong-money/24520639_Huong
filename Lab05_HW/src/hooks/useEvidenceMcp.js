import { useEffect, useState } from 'react';
import { registerEvidenceTools } from '../webmcp/registerEvidenceTools.js';

export default function useEvidenceMcp(requestConsent) {
  const [status, setStatus] = useState('checking');
  useEffect(() => {
    const lifetime = new AbortController();
    const registry = registerEvidenceTools(undefined, { requestConsent });
    registry.ready.then(ready => {
      if (!lifetime.signal.aborted) setStatus(ready ? 'ready' : 'unsupported');
    }).catch(() => {
      if (!lifetime.signal.aborted) setStatus('error');
    });
    return () => { lifetime.abort(); registry.dispose(); };
  }, [requestConsent]);
  return status;
}
