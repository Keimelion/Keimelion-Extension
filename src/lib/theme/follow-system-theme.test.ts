import { describe, expect, it, vi } from 'vitest'
import { followSystemTheme } from './follow-system-theme'

function stubColorScheme(isDark: boolean): (isDark: boolean) => void {
  const listeners = new Set<() => void>()
  const query = {
    matches: isDark,
    addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
  }
  vi.stubGlobal('matchMedia', () => query)
  return (nextIsDark) => {
    query.matches = nextIsDark
    listeners.forEach((listener) => {
      listener()
    })
  }
}

describe('followSystemTheme', () => {
  it('sets the dark class from the system and follows its changes until stopped', () => {
    const setSystemDark = stubColorScheme(true)
    const root = document.createElement('html')

    const stop = followSystemTheme(root)
    expect(root).toHaveClass('dark')

    setSystemDark(false)
    expect(root).not.toHaveClass('dark')

    stop()
    setSystemDark(true)
    expect(root).not.toHaveClass('dark')
  })
})
