import { useSyncExternalStore } from 'react'
import { storage } from 'wxt/utils/storage'
import { z } from 'zod'
import { createExternalStore } from '@/lib/external-store'
import { THEME_SETTINGS, ThemeSettings, crossFadeThemeChange } from './theme-settings'
import type { ThemeSetting } from './theme-settings'

// The web app's dark theme hangs on a `.dark` class (globals.css).
const DARK_CLASS_NAME = 'dark'
const DARK_SCHEME_QUERY = '(prefers-color-scheme: dark)'

// Inside `:is()`, a browser that does not know the pseudo-class matches nothing instead of throwing.
const THEME_FADE_SELECTOR = ':is(:active-view-transition)'

const themeSettingSchema = z.enum(THEME_SETTINGS).catch(ThemeSettings.SYSTEM)

const themeItem = storage.defineItem<unknown>('local:theme')

const themeSetting = createExternalStore<ThemeSetting>(ThemeSettings.SYSTEM)

export function useThemeSetting(): ThemeSetting {
  return useSyncExternalStore(themeSetting.subscribe, themeSetting.get)
}

export async function restoreThemeSetting(): Promise<void> {
  themeSetting.set(themeSettingSchema.parse(await themeItem.getValue()))
}

export async function chooseThemeSetting(setting: ThemeSetting): Promise<void> {
  crossFadeThemeChange(() => {
    themeSetting.set(setting)
  })
  await themeItem.setValue(setting)
}

// While the theme cross-fades, the browser sends every click to the root element.
export function isThemeFading(): boolean {
  return document.querySelector(THEME_FADE_SELECTOR) !== null
}

// Keeps the theme class right when the setting or the system changes, until stopped.
export function applyTheme(root: HTMLElement): () => void {
  const darkScheme = window.matchMedia(DARK_SCHEME_QUERY)
  const apply = (): void => {
    root.classList.toggle(DARK_CLASS_NAME, isDark(themeSetting.get(), darkScheme.matches))
  }
  apply()
  darkScheme.addEventListener('change', apply)
  const unsubscribe = themeSetting.subscribe(apply)
  return () => {
    darkScheme.removeEventListener('change', apply)
    unsubscribe()
  }
}

function isDark(setting: ThemeSetting, isSystemDark: boolean): boolean {
  if (setting === ThemeSettings.SYSTEM) return isSystemDark
  return setting === ThemeSettings.DARK
}
