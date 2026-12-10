import { z } from 'zod';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../config/firebase.js';
import { appealSchema, idempotencyKeySchema } from '../../shared/appealSchema.js';

export const appealInputSchema = appealSchema;
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v2';
export const currentUser = () => auth.currentUser;
export const watchCurrentUser = callback => onAuthStateChanged(auth, callback);
const responseSchema = z.object({ success: z.literal(true), data: z.object({
  _id: z.string().regex(/^[a-fA-F0-9]{24}$/), status: z.literal('DRAFT'),
}) });

export function abortable(promise, signal) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}
export async function stageAppeal(input, { expectedUid, idempotencyKey, signal } = {}) {
  const payload = appealInputSchema.parse(input);
  const key = idempotencyKeySchema.parse(idempotencyKey);
  const user = auth.currentUser;
  if (!user || user.uid !== expectedUid) throw new Error('Authentication changed. Review again.');
  signal?.throwIfAborted();
  const token = await user.getIdToken();
  signal?.throwIfAborted();
  if (auth.currentUser?.uid !== expectedUid) throw new Error('Authentication changed. Review again.');
  const response = await fetch(`${API_URL}/appeals/drafts`, {
    method: 'POST', signal,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, 'Idempotency-Key': key },
    body: JSON.stringify(payload),
  });
  if (!response.ok) throw new Error(`Appeal request failed (${response.status}).`);
  return responseSchema.parse(await response.json()).data;
}

export function failure(code, message) { return { success: false, error: { code, message } }; }
// Shared by explicit manual review and the native-consent adapter. Neither path auto-approves.
export function createAppealOperation({ requestConsent, stage = stageAppeal,
  getUser = currentUser, watchUser = watchCurrentUser, lifecycleSignal } = {}) {
  let busy = false;
  return async function reviewAndStage(input, { signal: executionSignal, interact } = {}) {
    const parsed = appealInputSchema.safeParse(input);
    if (!parsed.success) return failure('INVALID_INPUT', 'Invalid appeal input.');
    const user = getUser();
    if (!user?.uid) return failure('UNAUTHORIZED', 'Sign in before creating an appeal.');
    if (busy) return failure('CONSENT_PENDING', 'Another appeal is awaiting approval.');
    busy = true;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, lifecycleSignal, executionSignal].filter(Boolean));
    const payload = Object.freeze({ ...parsed.data });
    const expectedUid = user.uid;
    let unsubscribe = () => {};
    let interactionOpen = true, started = false, approved = false, submitted = false;
    try {
      signal.throwIfAborted();
      unsubscribe = watchUser(value => { if (value?.uid !== expectedUid) controller.abort(); });
      const review = async () => {
        if (!interactionOpen || started || signal.aborted) return false;
        started = true;
        try {
          approved = (await requestConsent(payload, { signal })) === true && !signal.aborted;
          return approved;
        } catch { approved = false; return false; }
      };
      await abortable(interact ? interact(review) : review(), signal);
      interactionOpen = false;
      signal.throwIfAborted();
      if (!approved) return failure('CONSENT_DENIED', 'The appeal was not approved.');
      if (getUser()?.uid !== expectedUid) return failure('AUTH_CHANGED', 'Authentication changed during approval.');
      const idempotencyKey = crypto.randomUUID();
      submitted = true;
      const draft = await stage(payload, { expectedUid, idempotencyKey, signal });
      return { success: true, data: { draftId: draft._id, status: 'DRAFT' } };
    } catch {
      return failure(submitted ? 'SUBMISSION_UNCERTAIN' : signal.aborted ? 'CANCELLED' : 'ACTION_FAILED',
        submitted ? 'The save result is uncertain. Do not retry blindly; the draft may already exist.'
          : 'The appeal was not saved. Review the request again.');
    } finally {
      interactionOpen = false;
      controller.abort();
      unsubscribe();
      busy = false;
    }
  };
}
