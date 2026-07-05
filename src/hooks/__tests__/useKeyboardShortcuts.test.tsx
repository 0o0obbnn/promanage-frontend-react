import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

// Mock react-router-dom's useNavigate — must run before importing the hook.
const mockNavigate = vi.fn()
vi.mock('react-router-dom', () => ({
  useNavigate: () => mockNavigate,
}))

import { useKeyboardShortcuts } from '../useKeyboardShortcuts'

const fireKey = (key: string, opts: { alt?: boolean; shift?: boolean; meta?: boolean; ctrl?: boolean } = {}) => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    altKey: !!opts.alt,
    shiftKey: !!opts.shift,
    metaKey: !!opts.meta,
    ctrlKey: !!opts.ctrl,
  })
  window.dispatchEvent(event)
}

describe('useKeyboardShortcuts', () => {
  beforeEach(() => {
    mockNavigate.mockClear()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  const wrapper = ({ children }: { children: ReactNode }) => <>{children}</>

  it('navigates to /dashboard on Alt+G', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('g', { alt: true })
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
  })

  it('navigates to /projects on Alt+P', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('p', { alt: true })
    expect(mockNavigate).toHaveBeenCalledWith('/projects')
  })

  it('navigates to /tasks on Alt+T', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('t', { alt: true })
    expect(mockNavigate).toHaveBeenCalledWith('/tasks')
  })

  it('navigates to /documents on Alt+D', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('d', { alt: true })
    expect(mockNavigate).toHaveBeenCalledWith('/documents')
  })

  it('navigates to /changes on Alt+C', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('c', { alt: true })
    expect(mockNavigate).toHaveBeenCalledWith('/changes')
  })

  it('does not navigate on a non-registered key', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('x', { alt: true })
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('does not navigate when Alt is not pressed (g alone)', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    fireKey('g')
    expect(mockNavigate).not.toHaveBeenCalled()
  })

  it('invokes onShowHelp on Shift+?', () => {
    const onShowHelp = vi.fn()
    renderHook(() => useKeyboardShortcuts({ onShowHelp }), { wrapper })
    fireKey('?', { shift: true })
    expect(onShowHelp).toHaveBeenCalledTimes(1)
  })

  it('allows Alt shortcuts even when target is an input', () => {
    renderHook(() => useKeyboardShortcuts(), { wrapper })
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()

    // Dispatch from the input so event.target is the input element.
    const event = new KeyboardEvent('keydown', {
      key: 'g',
      bubbles: true,
      altKey: true,
    })
    input.dispatchEvent(event)

    expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
    document.body.removeChild(input)
  })

  it('removes the listener on unmount', () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts(), { wrapper })
    unmount()
    fireKey('g', { alt: true })
    expect(mockNavigate).not.toHaveBeenCalled()
  })
})
