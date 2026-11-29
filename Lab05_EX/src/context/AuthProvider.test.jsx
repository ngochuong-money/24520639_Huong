import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AuthProvider from './AuthProvider.jsx'
import { useAuth } from './authContext.js'

const auth = vi.hoisted(() => ({ configured: true, listener: null, unsubscribe: vi.fn(), login: vi.fn(), logout: vi.fn() }))
vi.mock('../lib/firebase.js', () => ({
  get firebaseConfigured() { return auth.configured },
  getFirebaseAuth: () => ({ name: 'test-auth' }),
}))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  onAuthStateChanged: vi.fn((instance, listener) => { auth.listener = listener; return auth.unsubscribe }),
  signInWithPopup: auth.login,
  signOut: auth.logout,
}))

function Controls() {
  const { user, loading, pending, configured, error, login, logout } = useAuth()
  return <>
    <p>{loading ? 'Loading session' : user?.displayName || 'Signed out'}</p>
    <p role="status">{error}</p>
    <button type="button" disabled={!configured || loading || pending} onClick={user ? logout : login}>{user ? 'Logout' : 'Login'}</button>
  </>
}
beforeEach(() => { auth.configured = true; auth.listener = null; vi.clearAllMocks(); auth.login.mockResolvedValue(undefined); auth.logout.mockResolvedValue(undefined) })
afterEach(() => cleanup())

describe('AuthProvider', () => {
  it('subscribes to the session and unsubscribes on unmount', async () => {
    const { unmount } = render(<AuthProvider><Controls /></AuthProvider>)
    await waitFor(() => expect(auth.listener).toBeTypeOf('function'))
    act(() => auth.listener({ uid: 'u1', displayName: 'Demo user' }))
    expect(screen.getByText('Demo user')).toBeInTheDocument()
    unmount()
    expect(auth.unsubscribe).toHaveBeenCalledOnce()
  })

  it('shows setup guidance and disables login when config is missing', () => {
    auth.configured = false
    render(<AuthProvider><Controls /></AuthProvider>)
    expect(screen.getByRole('button', { name: 'Login' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Configure Firebase')
    expect(auth.listener).toBeNull()
  })

  it('handles popup cancellation and makes login available again', async () => {
    auth.login.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' })
    render(<AuthProvider><Controls /></AuthProvider>)
    await waitFor(() => expect(auth.listener).toBeTypeOf('function'))
    act(() => auth.listener(null))
    fireEvent.click(screen.getByRole('button', { name: 'Login' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Sign-in was cancelled.'))
    expect(screen.getByRole('button', { name: 'Login' })).toBeEnabled()
    expect(auth.login).toHaveBeenCalledOnce()
  })

  it('signs out using the modular SDK', async () => {
    render(<AuthProvider><Controls /></AuthProvider>)
    await waitFor(() => expect(auth.listener).toBeTypeOf('function'))
    act(() => auth.listener({ uid: 'u1', displayName: 'Demo user' }))
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }))
    await waitFor(() => expect(auth.logout).toHaveBeenCalledOnce())
    act(() => auth.listener(null))
    expect(screen.getByText('Signed out')).toBeInTheDocument()
  })
})
