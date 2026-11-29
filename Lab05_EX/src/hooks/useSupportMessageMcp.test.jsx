import { StrictMode } from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import useSupportMessageMcp from './useSupportMessageMcp.js'
import SupportConsentDialog from '../components/SupportConsentDialog.jsx'
import { postMessage } from '../features/chat/chatApi.js'

vi.mock('../features/chat/chatApi.js', () => ({ postMessage: vi.fn() }))
const original = Object.getOwnPropertyDescriptor(document, 'modelContext')
const originalNavigator = Object.getOwnPropertyDescriptor(navigator, 'modelContext')
const user = { uid: 'u1' }
const onMessage = vi.fn()
const client = { requestUserInteraction: async callback => callback() }
let tools
let register

function Harness() {
  const { request, decide, registrationError } = useSupportMessageMcp({ user, roomId: 'nasa', onMessage })
  return <>
    <button type="button">Manual composer</button>
    {registrationError && <p role="status">{registrationError}</p>}
    {request && <SupportConsentDialog key={request.id} request={request} onDecision={decide} />}
  </>
}
beforeEach(() => {
  vi.clearAllMocks()
  tools = new Map()
  register = vi.fn(async (tool, { signal }) => {
    if (tools.has(tool.name)) throw new Error('Duplicate')
    if (signal.aborted) return
    tools.set(tool.name, tool)
    signal.addEventListener('abort', () => {
      if (tools.get(tool.name) === tool) tools.delete(tool.name)
    }, { once: true })
  })
  Object.defineProperty(document, 'modelContext', { configurable: true, value: { registerTool: register } })
  postMessage.mockResolvedValue({ _id: 'm1', roomId: 'nasa', text: 'Hello' })
})
afterEach(() => {
  cleanup()
  if (original) Object.defineProperty(document, 'modelContext', original)
  else delete document.modelContext
  if (originalNavigator) Object.defineProperty(navigator, 'modelContext', originalNavigator)
  else delete navigator.modelContext
})
async function invoke() {
  await waitFor(() => expect(tools.has('sendSupportMessage')).toBe(true))
  let execution
  await act(async () => {
    execution = tools.get('sendSupportMessage').execute({ roomId: 'nasa', message: 'Hello' }, client)
    // The test deliberately exercises rejection paths as well as approval.
    void execution.catch(() => {})
  })
  return { execution }
}

describe('support-message registration and consent dialog', () => {
  it('unregisters its tool with the legacy navigator API', async () => {
    Object.defineProperty(document, 'modelContext', { configurable: true, value: undefined })
    const unregisterTool = vi.fn(async name => { tools.delete(name) })
    const registerTool = vi.fn(async tool => { tools.set(tool.name, tool) })
    Object.defineProperty(navigator, 'modelContext', { configurable: true, value: { registerTool, unregisterTool } })
    const { unmount } = render(<Harness />)
    await waitFor(() => expect(tools.size).toBe(1))
    unmount()
    await waitFor(() => expect(unregisterTool).toHaveBeenCalledWith('sendSupportMessage'))
    expect(tools.size).toBe(0)
  })
  it('keeps one registration and waits for approval under StrictMode', async () => {
    render(<StrictMode><Harness /></StrictMode>)
    const { execution } = await invoke()
    expect(tools.size).toBe(1)
    const dialog = screen.getByRole('dialog', { name: 'Send this public message?' })
    expect(dialog).toHaveAttribute('open')
    expect(screen.getByText('#nasa')).toBeInTheDocument()
    expect(screen.getByText('Hello')).toBeInTheDocument()
    expect(postMessage).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Approve and send' }))
    await act(async () => { await execution })
    expect(postMessage).toHaveBeenCalledOnce()
    expect(onMessage).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it.each(['Cancel', 'Escape'])('does not POST after %s', async action => {
    render(<Harness />)
    const { execution } = await invoke()
    if (action === 'Cancel') fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    else fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    await expect(execution).rejects.toThrow('cancelled')
    expect(postMessage).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('cancels consent and unregisters the tool when the room unmounts', async () => {
    const { unmount } = render(<Harness />)
    const { execution } = await invoke()
    unmount()
    await expect(execution).rejects.toThrow('cancelled')
    await waitFor(() => expect(tools.size).toBe(0))
    expect(postMessage).not.toHaveBeenCalled()
  })

  it('keeps the composer available if registration fails', async () => {
    register.mockRejectedValue(new Error('Unavailable'))
    render(<Harness />)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Assistant messaging is unavailable.'))
    expect(screen.getByRole('button', { name: 'Manual composer' })).toBeEnabled()
  })
})
