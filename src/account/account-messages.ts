import type { Locale } from '@keimelion/sdk/enums'
import { userDetailSchema } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { z } from 'zod'
import { sessionUserSchema } from '@/auth/auth-store'

export const AccountMessageTypes = {
  GET_ACCOUNT: 'account/get-account',
  SAVE_LOCALE: 'account/save-locale',
} as const

const localeSchema = userDetailSchema.shape.locale

export const accountMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(AccountMessageTypes.GET_ACCOUNT) }),
  z.object({ type: z.literal(AccountMessageTypes.SAVE_LOCALE), locale: localeSchema }),
])

const accountSchema = z.object({ locale: localeSchema, user: sessionUserSchema })

export type Account = z.output<typeof accountSchema>

// What the popup sends, and what the background reads once the schema has parsed it
export type AccountRequest = z.input<typeof accountMessageSchema>
export type AccountMessage = z.output<typeof accountMessageSchema>

// null when the account could not be read, whatever the reason.
export async function requestAccount(): Promise<Account | null> {
  const reply = await sendAccountRequest({ type: AccountMessageTypes.GET_ACCOUNT })
  return accountSchema.nullable().catch(null).parse(reply)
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
