import type { Locale } from '@keimelion/sdk/enums'
import { storage } from 'wxt/utils/storage'
import { z } from 'zod'
import type { SessionUser } from '@/auth/auth-store'
import { chooseLocale, readLocale } from '@/lib/i18n/locale'
import { requestAccount, requestSaveAccountLocale } from './account-messages'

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

// Gives the extension the account's language, or the account the one chosen offline. Resolves the
// account's user, null when it could not be read. A failure keeps the extension's language, silently.
export async function syncAccount(): Promise<SessionUser | null> {
  const choiceCountAtStart = choiceCount
  const wasPending = await isPending()
  if (wasPending) await sendToAccount(readLocale())
  const account = await requestAccount()
  if (account === null) return null
  const isExtensionLocaleNewer = wasPending || choiceCount !== choiceCountAtStart
  if (!isExtensionLocaleNewer && account.locale !== readLocale()) await chooseLocale(account.locale)
  return account.user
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
