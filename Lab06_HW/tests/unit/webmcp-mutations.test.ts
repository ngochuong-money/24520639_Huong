import { describe, expect, it, vi } from 'vitest';
import { createAppealTool } from '../../apps/web/src/features/webmcp/webmcp.mutations.js';
import { registerWebMCPTools } from '../../apps/web/src/features/webmcp/useWebMCP.js';
import type { WebMCPTool, WebMCPContext } from '../../apps/web/src/features/webmcp/webmcp.types.js';

const input = { title: 'Evidence review', message: 'A private community review draft for the isolated test.' };
const client = { requestUserInteraction: (callback: () => Promise<unknown>) => callback() };
function setup(confirm: () => Promise<boolean>) {
  const lifecycle = new AbortController();
  const activeUid = vi.fn(() => 'fixture-user');
  const saveDraft = vi.fn(async (payload: { clientRequestId: string }) => ({
    id: 'fixture-draft', status: 'DRAFT' as const, clientRequestId: payload.clientRequestId,
  }));
  return { lifecycle, activeUid, saveDraft, tool: createAppealTool(confirm, 'fixture-user', lifecycle.signal, { activeUid, saveDraft }) };
}

describe('Appeal mutation boundary', () => {
  it('saves the approved draft exactly once', async () => {
    const fixture = setup(async () => true);
    expect(await fixture.tool.execute(input, client)).toMatchObject({ success: true, data: { status: 'DRAFT' } });
    expect(fixture.saveDraft).toHaveBeenCalledTimes(1);
  });
  it('does not save when the user denies or consent API is missing', async () => {
    const fixture = setup(async () => false);
    expect(await fixture.tool.execute(input, client)).toMatchObject({ success: false });
    expect(await fixture.tool.execute(input, {})).toMatchObject({ success: false });
    expect(fixture.saveDraft).not.toHaveBeenCalled();
  });
  it('does not save after lifecycle cancellation or account switch', async () => {
    const cancelled = setup(async () => { cancelled.lifecycle.abort(); return true; });
    await cancelled.tool.execute(input, client);
    expect(cancelled.saveDraft).not.toHaveBeenCalled();

    const switched = setup(async () => { switched.activeUid.mockReturnValue('other-account'); return true; });
    await switched.tool.execute(input, client);
    expect(switched.saveDraft).not.toHaveBeenCalled();
  });
  it('serializes simultaneous approval attempts', async () => {
    let approve!: (value: boolean) => void;
    const fixture = setup(() => new Promise(resolve => { approve = resolve; }));
    const first = fixture.tool.execute(input, client);
    expect(await fixture.tool.execute(input, client)).toMatchObject({ success: false, error: { code: 'ACTION_IN_PROGRESS' } });
    approve(true);
    await first;
    expect(fixture.saveDraft).toHaveBeenCalledTimes(1);
  });
});

it('cleans up legacy registration and aborts stale execution on replacement', async () => {
  const registered = new Map<string, WebMCPTool>();
  const context: WebMCPContext = {
    async registerTool(tool) { registered.set(tool.name, tool); },
    unregisterTool(name) { registered.delete(name); },
  };
  const first = registerWebMCPTools(context, signal => [createAppealTool(async () => true, 'fixture-user', signal, { activeUid: () => 'fixture-user', saveDraft: vi.fn() })]);
  await first.ready;
  const stale = registered.get('draftCommunityAppeal');
  await first.dispose();
  expect(registered.size).toBe(0);
  expect(await stale?.execute(input, client)).toMatchObject({ success: false });
});
