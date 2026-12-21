import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createAppealSchema, appealResponseSchema } from '@s3t/shared';
import { authenticatedRequest, getCurrentFirebaseUser } from '../auth/auth.service';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import styles from '../justice/components/SocialFeed.module.css';

export default function AppealDraftForm() {
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const request = useRef<AbortController | null>(null);
  const requestId = useRef<string | null>(null);
  useEffect(() => () => request.current?.abort(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setError('');
    setStatus('');
    try {
      requestId.current ??= crypto.randomUUID();
      const input = createAppealSchema.parse({ clientRequestId: requestId.current, title, message });
      await authenticatedRequest(getCurrentFirebaseUser(), '/appeals/drafts', appealResponseSchema, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input), signal: controller.signal,
      });
      if (controller.signal.aborted) return;
      requestId.current = null;
      setTitle('');
      setMessage('');
      setStatus('Private draft saved.');
    } catch {
      if (!controller.signal.aborted) setError('Unable to save the draft. Review the content and retry.');
    } finally {
      request.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return <Card aria-label="Community appeal">
    <h2>Community appeal draft</h2>
    <form onSubmit={submit} className={styles.form}>
      <label className={styles.field}>Draft title
        <input value={title} required minLength={5} maxLength={150} disabled={pending} onChange={event => { requestId.current = null; setTitle(event.target.value); }} />
      </label>
      <label className={styles.field}>Draft content
        <textarea value={message} required minLength={20} maxLength={2000} rows={4} disabled={pending} onChange={event => { requestId.current = null; setMessage(event.target.value); }} />
      </label>
      <p>Your draft is saved privately.</p>
      <Button type="submit" disabled={pending}>{pending ? 'Saving...' : 'Save private draft'}</Button>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  </Card>;
}
