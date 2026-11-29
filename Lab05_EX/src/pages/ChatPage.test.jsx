import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ChatPage from './ChatPage.jsx'
import { AuthContext } from '../context/authContext.js'
import useRealtimeRoom from '../hooks/useRealtimeRoom.js'
import { postMessage } from '../features/chat/chatApi.js'

vi.mock('../hooks/useRealtimeRoom.js', () => ({ default: vi.fn() }))
vi.mock('../features/chat/chatApi.js', () => ({ postMessage: vi.fn() }))
const user = { uid: 'u1', displayName: 'Demo user' }
const accepted = vi.fn()
const auth = { user, loading: false, pending: false, error: '', configured: true, login: vi.fn(), logout: vi.fn() }
const renderChat = (value = auth) => render(<AuthContext.Provider value={value}><ChatPage /></AuthContext.Provider>)
beforeEach(() => {
  vi.clearAllMocks()
  useRealtimeRoom.mockReturnValue({ messages: [], loading: false, error: '', connection: 'connected', acceptMessage: accepted })
})
afterEach(() => cleanup())

describe('Chat page', () => {
  it('shows missing configuration without mounting a room', () => {
    renderChat({ ...auth, user: null, configured: false, error: 'Configure Firebase in .env.local to sign in.' })
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeDisabled()
    expect(screen.getByRole('alert')).toHaveTextContent('Configure Firebase')
    expect(useRealtimeRoom).not.toHaveBeenCalled()
  })

  it('disables invalid drafts and keeps a valid draft after a backend failure', async () => {
    postMessage.mockRejectedValueOnce(new Error('Route not found.'))
    renderChat()
    const input = screen.getByRole('textbox', { name: 'Your message' })
    const send = screen.getByRole('button', { name: 'Send message' })
    fireEvent.change(input, { target: { value: '   ' } })
    expect(send).toBeDisabled()
    fireEvent.change(input, { target: { value: 'a'.repeat(2001) } })
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(send).toBeDisabled()
    fireEvent.change(input, { target: { value: '  Hello  ' } })
    fireEvent.click(send)
    await waitFor(() => expect(screen.getByText(/Your draft was kept/)).toBeInTheDocument())
    expect(input).toHaveValue('  Hello  ')
    expect(send).toBeEnabled()
    expect(postMessage).toHaveBeenCalledWith('nasa', user, expect.any(AbortSignal), 'Hello')
    expect(postMessage).toHaveBeenCalledOnce()
  })

  it('changes rooms and resets the composer', () => {
    renderChat()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Old draft' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Discussion room' }), { target: { value: 'notNasa' } })
    expect(screen.getByRole('textbox')).toHaveValue('')
    expect(useRealtimeRoom).toHaveBeenLastCalledWith('notNasa', user)
    expect(screen.getByRole('heading', { name: '#notNasa' })).toBeInTheDocument()
  })

  it('aborts a send when the room is unmounted', async () => {
    let fail
    postMessage.mockImplementationOnce(() => new Promise((resolve, reject) => { fail = reject }))
    const { unmount } = renderChat()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Hello' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send message' }))
    const signal = postMessage.mock.calls[0][2]
    unmount()
    expect(signal.aborted).toBe(true)
    await act(async () => fail(new DOMException('Aborted', 'AbortError')))
  })
})
