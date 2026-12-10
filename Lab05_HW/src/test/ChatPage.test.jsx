import '@testing-library/jest-dom/vitest';
import { afterEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import AppProvider from '../context/AppProvider.jsx';
import { AuthStateContext, AuthActionsContext } from '../context/AuthContext.js';
import ChatPage from '../pages/ChatPage.jsx';

vi.mock('../config/firebase.js', () => ({
  auth: { currentUser: { uid: 'test-user', getIdToken: async () => 'test-token' } },
}));
vi.mock('../config/pusher.js', () => ({
  getPusherClient: () => ({
    subscribe: () => ({ subscribed: false, bind: vi.fn(), unbind: vi.fn() }),
    unsubscribe: vi.fn(), connection: { bind: vi.fn(), unbind: vi.fn() },
  }),
  disconnectPusher: vi.fn(),
}));

const user = { uid: 'test-user', getIdToken: async () => 'test-token' };
const actions = { login: vi.fn(), logout: vi.fn() };

function App({ currentUser = user }) {
  return <AuthStateContext.Provider value={{ user: currentUser, loading: false, busy: false, error: '' }}>
    <AuthActionsContext.Provider value={actions}>
      <AppProvider><ChatPage /></AppProvider>
    </AuthActionsContext.Provider>
  </AuthStateContext.Provider>;
}

function mockHistory() {
  const requests = [];
  vi.stubGlobal('fetch', vi.fn((url, { signal }) => new Promise(resolve => {
    requests.push({ url, signal, resolve });
  })));
  return requests;
}

function history(text, roomId = 'community-appeal-hub') {
  return { ok: true, json: async () => ({ success: true, data: [{
    _id: text, roomId, authorId: 'other-user', authorName: 'Other user',
    messageContent: text, createdAt: '2026-12-10T03:00:00.000Z',
  }] }) };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it('aborts the previous room history and ignores its late response', async () => {
  const requests = mockHistory();
  render(<App />);
  await waitFor(() => expect(requests).toHaveLength(1));
  fireEvent.click(screen.getByRole('button', { name: 'Hen Ho Nhung Khong Yeu' }));
  await waitFor(() => expect(requests).toHaveLength(2));
  expect(requests[0].signal.aborted).toBe(true);
  expect(requests[1].url).toContain('hen-ho-nhung-khong-yeu');
  await act(async () => {
    requests[0].resolve(history('Obsolete room message'));
    requests[1].resolve(history('Current room message', 'hen-ho-nhung-khong-yeu'));
  });
  expect(await screen.findByText('Current room message')).toBeVisible();
  expect(screen.queryByText('Obsolete room message')).not.toBeInTheDocument();
});

it('clears private messages and aborts pending history after logout', async () => {
  const requests = mockHistory();
  const view = render(<App />);
  await waitFor(() => expect(requests).toHaveLength(1));
  await act(async () => requests[0].resolve(history('Private message')));
  expect(await screen.findByText('Private message')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Refresh message history' }));
  await waitFor(() => expect(requests).toHaveLength(2));
  view.rerender(<App currentUser={null} />);
  expect(requests[1].signal.aborted).toBe(true);
  await act(async () => requests[1].resolve(history('Late private message')));
  expect(screen.getByRole('heading', { name: 'Join the community' })).toBeVisible();
  expect(screen.queryByText('Private message')).not.toBeInTheDocument();
  expect(screen.queryByText('Late private message')).not.toBeInTheDocument();
});
