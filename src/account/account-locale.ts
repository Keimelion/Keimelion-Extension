import type { Locale } from '@keimelion/sdk/enums'
import { storage } from 'wxt/utils/storage'
import { z } from 'zod'
import { chooseLocale, readLocale } from '@/lib/i18n/locale'
import { requestAccountLocale, requestSaveAccountLocale } from './account-messages'

// Popup only. Signed in, the account's language wins over the extension's: the extension keeps the
// last one known, so the popup opens in it without waiting for the API.

// Set while a language chosen in the extension has not reached the account: the account's would
// otherwise replace it at the next opening.
const pendingItem = storage.defineItem<unknown>('local:accountLocalePending')

// Counts the languages chosen since the popup opened: one chosen while the account's is read wins.
let choiceCount = 0

export async function chooseAccountLocale(locale: Locale): Promise<void> {
  choiceCount += 1
  await Promise.all([chooseLocale(locale), pendingItem.setValue(true)])
  await sendToAccount(locale)
}

// Gives the extension the account's language, or the account the one chosen offline. A failure
// keeps the extension's, silently.
export async function syncAccountLocale(): Promise<void> {
  const choiceCountAtStart = choiceCount
  if (await isPending()) {
    await sendToAccount(readLocale())
    return
  }
  const accountLocale = await requestAccountLocale()
  if (accountLocale === null || choiceCount !== choiceCountAtStart) return
  if (accountLocale !== readLocale()) await chooseLocale(accountLocale)
}

async function sendToAccount(locale: Locale): Promise<void> {
  const choiceCountAtStart = choiceCount
  const isSaved = await requestSaveAccountLocale(locale)
  // A newer choice is still on its way: it clears the flag itself
  if (isSaved && choiceCount === choiceCountAtStart) await pendingItem.removeValue()
}

async function isPending(): Promise<boolean> {
  return z.literal(true).safeParse(await pendingItem.getValue()).success
}
