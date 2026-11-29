import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, useLocation, useNavigate } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import AppProvider from './context/AppProvider.jsx'
import AuthProvider from './context/AuthProvider.jsx'

vi.mock('./lib/firebase.js', () => ({ firebaseConfigured: false, getFirebaseAuth: vi.fn() }))

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} })
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals() })

function LocationProbe() {
  const location = useLocation()
  const navigate = useNavigate()
  return <><p data-testid="pathname">{location.pathname}</p><button type="button" onClick={() => navigate(-1)}>Probe back</button></>
}
function renderApp(entries) {
  return render(<MemoryRouter initialEntries={entries}><AppProvider><AuthProvider><App /></AuthProvider></AppProvider><LocationProbe /></MemoryRouter>)
}
const findMainHeading = (name) => within(screen.getByRole('main')).findByRole('heading', { level: 1, name })
const titles = { Evidence: 'Every perspective deserves context.', Reels: 'Evidence in motion.', Chat: 'A place for every perspective.' }

describe('workspace route table', () => {
  it('renders Evidence at the index without redirecting', async () => {
    renderApp(['/'])
    expect(await findMainHeading(titles.Evidence)).toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/)
    expect(screen.getByRole('link', { name: 'Evidence', exact: true })).toHaveAttribute('aria-current', 'page')
  })

  it.each([['/reels', 'Reels'], ['/chat', 'Chat']])('supports direct loading of %s', async (path, label) => {
    renderApp([path])
    expect(await findMainHeading(titles[label])).toBeInTheDocument()
    expect(screen.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page')
  })

  it('follows URL navigation, supports back, and preserves the selected theme', async () => {
    renderApp(['/'])
    await findMainHeading(titles.Evidence)
    const toggle = screen.getByRole('button', { name: 'Dark theme' })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    fireEvent.click(toggle)
    expect(toggle).toHaveTextContent('Light')
    expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(document.documentElement.dataset.theme).toBe('light')
    for (const label of ['Reels', 'Chat']) {
      fireEvent.click(screen.getByRole('link', { name: label, exact: true }))
      expect(await findMainHeading(titles[label])).toBeInTheDocument()
      expect(screen.getByRole('link', { name: label, exact: true })).toHaveAttribute('aria-current', 'page')
      expect(screen.getByRole('link', { name: 'Evidence', exact: true })).not.toHaveAttribute('aria-current')
      expect(document.documentElement.dataset.theme).toBe('light')
    }
    fireEvent.click(screen.getByRole('button', { name: 'Probe back' }))
    expect(await findMainHeading(titles.Reels)).toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/reels$/)
  })

  it.each([['/gallery', 'Gallery'], ['/deck', 'Swipe Deck'], ['/gallery?category=evidence', 'Gallery']])('preserves the old route %s', async (path, heading) => {
    renderApp([path])
    expect(await findMainHeading(heading)).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main', exact: true })).toBeInTheDocument()
  })

  it('retains navigation between the old Lab 4 routes', async () => {
    renderApp(['/deck'])
    await findMainHeading('Swipe Deck')
    expect(screen.getByRole('link', { name: 'Deck', exact: true })).toHaveAttribute('aria-current', 'page')
    fireEvent.click(screen.getByRole('link', { name: 'Gallery', exact: true }))
    expect(await findMainHeading('Gallery')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Gallery', exact: true })).toHaveAttribute('aria-current', 'page')
  })

  it.each(['/nope', '/gallery/unknown', '/deck/extra/segments'])('recovers from %s through the 404 return link', async (path) => {
    renderApp([path])
    expect(await findMainHeading('This page is outside the archive.')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main navigation', exact: true })).toBeInTheDocument()
    expect(document.querySelectorAll('[aria-current=page]')).toHaveLength(0)
    const back = screen.getByRole('link', { name: 'Return to evidence' })
    expect(back).toHaveAttribute('href', '/')
    fireEvent.click(back)
    expect(await findMainHeading(titles.Evidence)).toBeInTheDocument()
    expect(screen.getByTestId('pathname')).toHaveTextContent(/^\/$/)
  })
})
