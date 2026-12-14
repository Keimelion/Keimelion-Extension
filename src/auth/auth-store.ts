import { z } from 'zod'
import { userDetailSchema } from '@keimelion/sdk/schemas'
import type { RefreshResponseParsed } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { storage } from 'wxt/utils/storage'

const sessionUserSchema = userDetailSchema.pick({ id: true, email: true, username: true })

const storedSessionSchema = z.object({
  refreshToken: z.string().min(1),
  user: sessionUserSchema,
})

export type SessionUser = z.output<typeof sessionUserSchema>
export type StoredSession = z.output<typeof storedSessionSchema>

// local: survives a browser restart. session: kept in memory by the browser, so it outlives the
// service worker (stopped after ~30 s idle) but never reaches the disk.
const sessionItem = storage.defineItem<unknown>('local:session')
const accessTokenItem = storage.defineItem<string>('session:accessToken')

export async function readSession(): Promise<StoredSession | null> {
  const parsed = storedSessionSchema.safeParse(await sessionItem.getValue())
  return parsed.success ? parsed.data : null
}

export async function readAccessToken(): Promise<string | null> {
  return accessTokenItem.getValue()
}

// The refresh token goes first: if the worker dies in between, the next start only has to refresh.
export async function saveSession(tokens: RefreshResponseParsed, user: SessionUser): Promise<void> {
  const session = storedSessionSchema.parse({ refreshToken: tokens.refreshToken, user })
  await sessionItem.setValue(session)
  await accessTokenItem.setValue(tokens.accessToken)
}

export async function clearSession(): Promise<void> {
  await Promise.all([sessionItem.removeValue(), accessTokenItem.removeValue()])
}

// storage.local is readable by content scripts unless restricted (storage.session already is).
// Firefox has no setAccessLevel.
export async function restrictStorageToExtensionPages(): Promise<void> {
  const localArea: Partial<Pick<typeof browser.storage.local, 'setAccessLevel'>> =
    browser.storage.local
  await localArea.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' })
}
