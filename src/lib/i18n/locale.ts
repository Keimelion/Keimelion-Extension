import { useSyncExternalStore } from 'react'
import { browser } from 'wxt/browser'
import { storage } from 'wxt/utils/storage'
import { z } from 'zod'
import { DEFAULT_LOCALE, LOCALES } from '@keimelion/sdk/enums'
import type { Locale } from '@keimelion/sdk/enums'
import { crossFadePage } from '@/lib/page-fade'
import { chosenMessages, translate } from './messages'
import type { LocaleMessages } from './messages'

export const LOCALE_NATIVE_NAMES: Readonly<Record<Locale, string>> = {
  fr: 'Français',
  en: 'English',
}

const localeSchema = z.enum(LOCALES)

// Empty until the user picks a language: the popup then follows the browser's.
const localeItem = storage.defineItem<unknown>('local:locale')

// The language the messages are shown in, chosen or not.
export function readLocale(): Locale {
  return localeSchema.catch(DEFAULT_LOCALE).parse(translate('common.locale'))
}

export function useLocale(): Locale {
  return useSyncExternalStore(chosenMessages.subscribe, readLocale)
}

export async function restoreLocale(): Promise<void> {
  const stored = localeSchema.safeParse(await localeItem.getValue())
  if (stored.success) chosenMessages.set(await loadMessages(stored.data))
}

export async function chooseLocale(locale: Locale): Promise<void> {
  const messages = await loadMessages(locale)
  crossFadePage(() => {
    chosenMessages.set(messages)
  })
  await localeItem.setValue(locale)
}

// browser.i18n only speaks the browser's language: the chosen one is read from the same locale
// files, which ship with the extension.
async function loadMessages(locale: Locale): Promise<LocaleMessages> {
  const response = await fetch(browser.runtime.getURL(`/_locales/${locale}/messages.json`))
  // A file of this package, whose keys a test keeps equal in every language
  return (await response.json()) as LocaleMessages
}
