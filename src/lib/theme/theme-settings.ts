// Copied from Keimelion-Web src/components/shared/theme-picker/theme-settings.ts, keep in sync.
import { flushSync } from 'react-dom'
import type { MessageId } from '@/lib/i18n/messages'

export const ThemeSettings = {
  LIGHT: 'light',
  DARK: 'dark',
  SYSTEM: 'system',
} as const

export type ThemeSetting = (typeof ThemeSettings)[keyof typeof ThemeSettings]

export const THEME_SETTINGS: readonly ThemeSetting[] = [
  ThemeSettings.LIGHT,
  ThemeSettings.DARK,
  ThemeSettings.SYSTEM,
]

export const THEME_LABEL_IDS: Readonly<Record<ThemeSetting, MessageId>> = {
  [ThemeSettings.LIGHT]: 'common.theme_picker.light',
  [ThemeSettings.DARK]: 'common.theme_picker.dark',
  [ThemeSettings.SYSTEM]: 'common.theme_picker.system',
}

export function crossFadeThemeChange(applyTheme: () => void): void {
  if (!('startViewTransition' in document)) {
    applyTheme()
    return
  }
  document.startViewTransition(() => {
    flushSync(applyTheme)
  })
}
