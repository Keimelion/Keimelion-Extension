import type { Locale } from '@keimelion/sdk/enums'
import { userDetailSchema } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { z } from 'zod'

export const AccountMessageTypes = {
  GET_LOCALE: 'account/get-locale',
  SAVE_LOCALE: 'account/save-locale',
} as const

const localeSchema = userDetailSchema.shape.locale

export const accountMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(AccountMessageTypes.GET_LOCALE) }),
  z.object({ type: z.literal(AccountMessageTypes.SAVE_LOCALE), locale: localeSchema }),
])

// What the popup sends, and what the background reads once the schema has parsed it
export type AccountRequest = z.input<typeof accountMessageSchema>
export type AccountMessage = z.output<typeof accountMessageSchema>

// null when the account could not be read, whatever the reason.
export async function requestAccountLocale(): Promise<Locale | null> {
  const reply = await sendAccountRequest({ type: AccountMessageTypes.GET_LOCALE })
  return localeSchema.nullable().catch(null).parse(reply)
}

// Resolves whether the account took the language.
export async function requestSaveAccountLocale(locale: Locale): Promise<boolean> {
  const reply = await sendAccountRequest({ type: AccountMessageTypes.SAVE_LOCALE, locale })
  return reply === true
}

// Never rejects: the message itself is refused when no background answers.
function sendAccountRequest(request: AccountRequest): Promise<unknown> {
  return browser.runtime.sendMessage<AccountRequest, unknown>(request).catch(() => null)
}
