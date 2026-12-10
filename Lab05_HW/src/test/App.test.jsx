/* @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';

import { Profiler } from 'react';

import {
  describe,
  it,
  expect,
  afterEach,
  beforeEach,
  vi,
} from 'vitest';

import {
  render,
  screen,
  fireEvent,
  cleanup,
} from '@testing-library/react';

import { MemoryRouter } from 'react-router';

import App from '../App.jsx';
import BaseAppProvider from '../context/AppProvider.jsx';
import ChatProvider from '../context/ChatProvider.jsx';

function AppProvider({ children }) {
  return <BaseAppProvider><ChatProvider>{children}</ChatProvider></BaseAppProvider>;
}

vi.mock('../config/firebase.js', () => ({ auth: { currentUser: null } }));
vi.mock('../config/pusher.js', () => ({ getPusherClient: vi.fn(), disconnectPusher: vi.fn() }));

vi.mock('../context/useAuth.js', () => ({
  useAuthState: () => ({ user: null, loading: false, busy: false, error: '' }),
  useAuthActions: () => ({ login: vi.fn(), logout: vi.fn() }),
}));

import ThemeToggle from '../components/ThemeToggle.jsx';

import {
  useChatDispatch,
  useEvidenceDispatch,
  useChatState,
  useEvidenceState,
  useThemeState,
} from '../context/useAppContext.js';

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: [] }),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppProvider>
        <App />
      </AppProvider>
    </MemoryRouter>
  );
}

describe('Application routing', () => {
  it('redirects the root route to Evidence Reels', async () => {
    renderApp();

    expect(
      await screen.findByRole('heading', {
        name: 'Evidence Reels',
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it('navigates to AI Copilot', async () => {
    renderApp('/reels');

    fireEvent.click(
      screen.getByRole('link', { name: 'AI Copilot' })
    );

    expect(
      await screen.findByRole('heading', {
        name: 'AI Copilot',
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it('navigates to Community Chat', async () => {
    renderApp('/reels');

    fireEvent.click(
      screen.getByRole('link', {
        name: 'Community Chat',
      })
    );

    expect(
      await screen.findByRole('heading', {
        name: 'Community Chat',
        level: 1,
      })
    ).toBeInTheDocument();
  });

  it('renders an accessible 404 page', async () => {
    renderApp('/invalid-route');

    expect(
      await screen.findByRole('heading', {
        name: 'Page not found',
        level: 1,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByRole('link', {
        name: 'Back to Evidence Reels',
      })
    ).toHaveAttribute('href', '/reels');
  });
});

describe('Theme switching', () => {
  it('switches themes and persists the preference', () => {
    render(
      <AppProvider>
        <ThemeToggle />
      </AppProvider>
    );

    const button = screen.getByRole('button', {
      name: 'Dark mode',
    });

    expect(document.documentElement.dataset.theme)
      .toBe('dark');

    fireEvent.click(button);

    expect(document.documentElement.dataset.theme)
      .toBe('light');

    expect(localStorage.getItem('app-theme'))
      .toBe('light');

    expect(button).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });
});

function ChatUpdateButton() {
  const dispatch = useChatDispatch();

  return (
    <button
      type="button"
      onClick={() =>
        dispatch({
          type: 'APPEND_MESSAGE',
          payload: {
            roomId: 'community-appeal-hub',
            message: {
              _id: 'test-message',
              messageContent: 'Test',
            },
          },
        })
      }
    >
      Update chat
    </button>
  );
}

function EvidenceUpdateButton() {
  const dispatch = useEvidenceDispatch();

  return (
    <button
      type="button"
      onClick={() =>
        dispatch({
          type: 'SET_EVIDENCE',
          payload: [{ _id: 'test-reel' }],
        })
      }
    >
      Update evidence
    </button>
  );
}

function EvidenceProbe({ onRender }) {
  const { evidenceList } = useEvidenceState();
  return <Profiler id="Evidence" onRender={onRender}>
    <output aria-label="Evidence count">{evidenceList.length}</output>
  </Profiler>;
}

function ChatProbe({ onRender }) {
  const { messagesByRoom } = useChatState();
  return <Profiler id="Chat" onRender={onRender}>
    <output aria-label="Message count">{messagesByRoom['community-appeal-hub']?.length ?? 0}</output>
  </Profiler>;
}

function ProfiledThemeToggle({ onRender }) {
  useThemeState();
  return <Profiler id="ThemeToggle" onRender={onRender}><ThemeToggle /></Profiler>;
}

describe('Context render isolation', () => {
  it('updates only the subscribed state domain and keeps dispatch consumers stable', () => {
    const evidenceRender = vi.fn();
    const chatRender = vi.fn();
    const dispatchRender = vi.fn();
    render(
      <AppProvider>
        <EvidenceProbe onRender={evidenceRender} />
        <ChatProbe onRender={chatRender} />
        <Profiler id="Dispatch" onRender={dispatchRender}>
          <EvidenceUpdateButton />
          <ChatUpdateButton />
        </Profiler>
        <ThemeToggle />
      </AppProvider>
    );
    evidenceRender.mockClear();
    chatRender.mockClear();
    dispatchRender.mockClear();

    fireEvent.click(screen.getByRole('button', { name: 'Update chat' }));
    expect(screen.getByLabelText('Message count')).toHaveTextContent('1');
    expect(chatRender).toHaveBeenCalled();
    expect(evidenceRender).not.toHaveBeenCalled();
    expect(dispatchRender).not.toHaveBeenCalled();

    chatRender.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Update evidence' }));
    expect(screen.getByLabelText('Evidence count')).toHaveTextContent('1');
    expect(evidenceRender).toHaveBeenCalled();
    expect(chatRender).not.toHaveBeenCalled();
    expect(dispatchRender).not.toHaveBeenCalled();

    evidenceRender.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }));
    expect(evidenceRender).not.toHaveBeenCalled();
    expect(chatRender).not.toHaveBeenCalled();
    expect(dispatchRender).not.toHaveBeenCalled();
  });

  it('does not re-render ThemeToggle on unrelated updates', () => {
    const onRender = vi.fn();

    render(
      <AppProvider>
        <ProfiledThemeToggle onRender={onRender} />

        <ChatUpdateButton />
        <EvidenceUpdateButton />
      </AppProvider>
    );

    expect(onRender).toHaveBeenCalled();

    onRender.mockClear();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Update chat',
      })
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Update evidence',
      })
    );

    expect(onRender).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Dark mode' }));
    expect(onRender).toHaveBeenCalled();
  });
});
