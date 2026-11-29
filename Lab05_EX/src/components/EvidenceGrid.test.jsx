import { fireEvent, render, screen } from '@testing-library/react'
import { Profiler } from 'react'
import { describe, expect, it, vi } from 'vitest'
import EvidenceGrid from './EvidenceGrid.jsx'
import ThemeToggle from './ThemeToggle.jsx'
import AppProvider from '../context/AppProvider.jsx'

vi.mock('./ThemeToggle.jsx', async (importOriginal) => {
  const actual = await importOriginal()
  return { ...actual, default: vi.fn(actual.default) }
})

const clips = Array.from({ length: 13 }, (_, index) => ({
  _id: `ev-${index + 1}`,
  title: `Evidence ${index + 1}`,
  player: 'Himass',
  type: 'Handcam',
  description: 'Demo evidence.',
}))

describe('EvidenceGrid', () => {
  it('updates pagination without committing ThemeToggle again', () => {
    const gridCommits = vi.fn()
    render(
      <AppProvider>
        <ThemeToggle />
        <Profiler id="grid" onRender={gridCommits}><EvidenceGrid clips={clips} /></Profiler>
      </AppProvider>,
    )
    const themeBefore = ThemeToggle.mock.calls.length
    const gridBefore = gridCommits.mock.calls.length
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(ThemeToggle).toHaveBeenCalledTimes(themeBefore)
    expect(gridCommits.mock.calls.length).toBeGreaterThan(gridBefore)
    fireEvent.click(screen.getByRole('button', { name: 'Dark theme' }))
    expect(screen.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'false')
    expect(ThemeToggle.mock.calls.length).toBeGreaterThan(themeBefore)
  })
  it('handles first and last page boundaries', () => {
    render(<EvidenceGrid clips={clips} />)

    expect(screen.getAllByRole('article')).toHaveLength(6)
    expect(screen.getByRole('button', { name: 'Previous page' }).disabled).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByText('Evidence 7')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getAllByRole('article')).toHaveLength(1)
    expect(screen.getByText('Evidence 13')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Next page' }).disabled).toBe(true)
  })

  it('renders an empty state without pagination', () => {
    render(<EvidenceGrid clips={[]} />)

    expect(screen.getByText('No evidence found')).toBeTruthy()
    expect(screen.queryByRole('navigation', { name: 'Evidence pages' })).toBeNull()
  })

  it('clamps the visible page when the dataset shrinks', () => {
    const { rerender } = render(<EvidenceGrid clips={clips} />)

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))

    rerender(<EvidenceGrid clips={clips.slice(0, 2)} />)

    expect(screen.getAllByRole('article')).toHaveLength(2)
    expect(screen.getByRole('button', { name: 'Page 1' }).getAttribute('aria-current'))
      .toBe('page')
    expect(screen.getByRole('button', { name: 'Next page' }).disabled).toBe(true)

    rerender(<EvidenceGrid clips={[]} />)
    expect(screen.getByText('No evidence found')).toBeTruthy()
  })

  it('resets pagination when changing the page size', () => {
    render(<EvidenceGrid clips={clips} />)

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }))
    fireEvent.change(screen.getByRole('combobox', { name: 'Items per page' }), {
      target: { value: '12' },
    })

    expect(screen.getAllByRole('article')).toHaveLength(12)
    expect(screen.getByRole('button', { name: 'Previous page' }).disabled).toBe(true)
  })

  it('renders loading and retry states', () => {
    const onRetry = vi.fn()
    const { rerender } = render(<EvidenceGrid clips={[]} loading />)

    expect(screen.getByRole('status').textContent).toContain('Loading evidence')

    rerender(
      <EvidenceGrid clips={[]} error="Unable to load evidence." onRetry={onRetry} />,
    )

    expect(screen.getByRole('alert').textContent).toContain('Unable to load evidence.')
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(onRetry).toHaveBeenCalledOnce()
  })
})
