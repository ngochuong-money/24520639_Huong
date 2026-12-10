/* @vitest-environment jsdom */

import '@testing-library/jest-dom/vitest';

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from 'vitest';

import {
  render,
  screen,
  act,
  cleanup,
  fireEvent,
} from '@testing-library/react';

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

import AuthProvider from
  '../context/AuthProvider.jsx';

import {
  useAuthState,
  useAuthActions,
} from '../context/useAuth.js';

vi.mock('../config/firebase.js', () => ({
  auth: {},
  googleProvider: {},
}));

vi.mock('firebase/auth', () => ({
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
}));

let listener;
const unsubscribe = vi.fn();

function Consumer() {
  const {
    user,
    loading,
    error,
  } = useAuthState();

  const {
    login,
    logout,
  } = useAuthActions();

  return (
    <>
      <p>
        {loading
          ? 'Loading'
          : user?.displayName || 'Guest'}
      </p>

      <p role="status">{error}</p>

      <button type="button" onClick={login}>
        Login
      </button>

      <button type="button" onClick={logout}>
        Logout
      </button>
    </>
  );
}

function setup() {
  return render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );
}

beforeEach(() => {
  vi.mocked(onAuthStateChanged)
    .mockImplementation((auth, callback) => {
      listener = callback;
      return unsubscribe;
    });

  vi.mocked(signInWithPopup)
    .mockResolvedValue({});

  vi.mocked(signOut)
    .mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('Authentication provider', () => {
  it('starts in loading state', () => {
    setup();

    expect(
      screen.getByText('Loading')
    ).toBeInTheDocument();
  });

  it('restores an authenticated user', () => {
    setup();

    act(() => {
      listener({
        uid: 'user-001',
        displayName: 'Test User',
      });
    });

    expect(
      screen.getByText('Test User')
    ).toBeInTheDocument();
  });

  it('handles signed-out state', () => {
    setup();

    act(() => listener(null));

    expect(
      screen.getByText('Guest')
    ).toBeInTheDocument();
  });

  it('calls Google sign-in', async () => {
    setup();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Login',
        })
      );
    });

    expect(
      signInWithPopup
    ).toHaveBeenCalledTimes(1);
  });

  it('calls Firebase sign-out', async () => {
    setup();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Logout',
        })
      );
    });

    expect(signOut).toHaveBeenCalledTimes(1);
  });

  it('handles cancelled login', async () => {
    vi.mocked(signInWithPopup)
      .mockRejectedValueOnce({
        code: 'auth/popup-closed-by-user',
      });

    setup();

    await act(async () => {
      fireEvent.click(
        screen.getByRole('button', {
          name: 'Login',
        })
      );
    });

    expect(
      screen.getByRole('status')
    ).toHaveTextContent(
      'Sign-in was cancelled.'
    );
  });

  it('cleans up authentication listener', () => {
    const { unmount } = setup();

    unmount();

    expect(
      unsubscribe
    ).toHaveBeenCalledTimes(1);
  });
});
