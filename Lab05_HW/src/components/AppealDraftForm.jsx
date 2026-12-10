import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuthState } from '../context/useAuth.js';
import { appealInputSchema, createAppealOperation } from '../services/appealService.js';
import styles from '../pages/CopilotPage.module.css';

export default function AppealDraftForm({ reelId, requestConsent }) {
  const { user, loading } = useAuthState();
  const [text, setText] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const request = useRef(null);
  const review = useMemo(() => createAppealOperation({ requestConsent }), [requestConsent]);
  const valid = appealInputSchema.safeParse({ reelId, verifiedData: text }).success;
  const reviewDisabled = !user || loading || !valid;
  useEffect(() => () => request.current?.abort(), []);
  async function submit(event) {
    event.preventDefault();
    if (!event.nativeEvent.isTrusted || saving || !valid || !user) return;
    const controller = new AbortController();
    request.current = controller;
    setSaving(true); setFeedback('');
    try {
      const result = await review({ reelId, verifiedData: text }, { signal: controller.signal });
      if (!controller.signal.aborted) setFeedback(result.success
        ? `Private draft saved: ${result.data.draftId}. Nothing was published.` : result.error.message);
    } finally {
      if (!controller.signal.aborted) setSaving(false);
    }
  }
  return (
    <section className={styles.results} aria-labelledby="appeal-tool-title">
      <h2 id="appeal-tool-title">Community Appeal Assistant</h2>
      <p>Agent requests open a review dialog for your approval. You can also prepare a private draft here. Nothing is published or sent to chat.</p>
      {!user && <p>Sign in with Google to review and save a draft.</p>}
      <form className={styles.appealForm} onSubmit={submit} aria-busy={saving}>
        <label htmlFor="appeal-text">Proposed appeal</label>
        <textarea id="appeal-text" rows={5} minLength={20} maxLength={2000}
          value={text} onChange={event => { setText(event.target.value); setFeedback(''); }}
          disabled={loading || !user || saving} aria-describedby="appeal-help" required />
        <p id="appeal-help">20-2000 characters. Review the exact normalized text before saving. Proposed text is not automatically verified evidence.</p>
        <button type="submit" className={styles.analyzeButton} disabled={reviewDisabled} aria-disabled={!reviewDisabled && saving ? true : undefined}>
          {saving ? 'Review in progress...' : 'Review draft'}
        </button>
      </form>
      <p role="status">{feedback}</p>
    </section>
  );
}
