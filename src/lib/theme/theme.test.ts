import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { storage } from 'wxt/utils/storage'
import { applyTheme, chooseThemeSetting, restoreThemeSetting } from './theme'
import { ThemeSettings } from './theme-settings'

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

describe('theme', () => {
  beforeEach(async () => {
    await restoreThemeSetting()
  })

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition')
  })

  it('follows the system and its changes until stopped', () => {
    const setSystemDark = stubColorScheme(true)
    const root = document.createElement('html')

    const stop = applyTheme(root)
    expect(root).toHaveClass('dark')

    setSystemDark(false)
    expect(root).not.toHaveClass('dark')

    stop()
    setSystemDark(true)
    expect(root).not.toHaveClass('dark')
  })

  it('keeps a chosen theme whatever the system, and after a restart', async () => {
    const setSystemDark = stubColorScheme(false)
    const root = document.createElement('html')
    const stop = applyTheme(root)

    await chooseThemeSetting(ThemeSettings.DARK)
    expect(root).toHaveClass('dark')
    setSystemDark(false)
    expect(root).toHaveClass('dark')

    await restoreThemeSetting()
    expect(root).toHaveClass('dark')

    await chooseThemeSetting(ThemeSettings.SYSTEM)
    expect(root).not.toHaveClass('dark')
    stop()
  })

  it('cross-fades a chosen theme when the browser supports view transitions', async () => {
    stubColorScheme(false)
    const startViewTransition = vi.fn((update: () => void) => {
      update()
    })
    Object.defineProperty(document, 'startViewTransition', {
      value: startViewTransition,
      configurable: true,
    })
    const root = document.createElement('html')
    const stop = applyTheme(root)

    await chooseThemeSetting(ThemeSettings.DARK)

    expect(startViewTransition).toHaveBeenCalledTimes(1)
    expect(root).toHaveClass('dark')
    stop()
  })

  it('falls back to the system when the stored value is unknown', async () => {
    stubColorScheme(true)
    const root = document.createElement('html')
    await storage.setItem('local:theme', 'sepia')

    await restoreThemeSetting()
    const stop = applyTheme(root)

    expect(root).toHaveClass('dark')
    stop()
  })
})
