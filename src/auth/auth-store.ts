import { z } from 'zod'
import { imageDetailSchema, userDetailSchema } from '@keimelion/sdk/schemas'
import type { RefreshResponseParsed } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { storage } from 'wxt/utils/storage'

// Only the picture's urls: the dates of the full image do not survive the JSON of the storage. A
// session stored without a picture, or with one no longer readable, must stay valid: hence catch.
const sessionAvatarSchema = imageDetailSchema.pick({ urls: true }).nullable().catch(null)

export const sessionUserSchema = userDetailSchema
  .pick({ id: true, email: true, username: true })
  .extend({ avatar: sessionAvatarSchema })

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
// The email of the last session the API refused for good, to offer to log in again. Never a token.
const expiredSessionEmailItem = storage.defineItem<unknown>('local:expiredSessionEmail')

const expiredSessionEmailSchema = sessionUserSchema.shape.email

export async function readSession(): Promise<StoredSession | null> {
  const parsed = storedSessionSchema.safeParse(await sessionItem.getValue())
  return parsed.success ? parsed.data : null
}

export async function readAccessToken(): Promise<string | null> {
  return accessTokenItem.getValue()
}

export async function readExpiredSessionEmail(): Promise<string | null> {
  const parsed = expiredSessionEmailSchema.safeParse(await expiredSessionEmailItem.getValue())
  return parsed.success ? parsed.data : null
}

// The refresh token goes first: if the worker dies in between, the next start only has to refresh.
export async function saveSession(tokens: RefreshResponseParsed, user: SessionUser): Promise<void> {
  const session = storedSessionSchema.parse({ refreshToken: tokens.refreshToken, user })
  await sessionItem.setValue(session)
  await Promise.all([
    accessTokenItem.setValue(tokens.accessToken),
    expiredSessionEmailItem.removeValue(),
  ])
}

// Does nothing once the session is gone or belongs to someone else.
export async function saveSessionUser(user: SessionUser): Promise<void> {
  const session = await readSession()
  if (session?.user.id !== user.id) return
  await sessionItem.setValue(storedSessionSchema.parse({ ...session, user }))
}

export async function clearSession(): Promise<void> {
  await Promise.all([
    sessionItem.removeValue(),
    accessTokenItem.removeValue(),
    expiredSessionEmailItem.removeValue(),
  ])
}

// Clears a session the API refused for good, keeping only its email.
export async function expireSession(email: string): Promise<void> {
  await Promise.all([sessionItem.removeValue(), accessTokenItem.removeValue()])
  await expiredSessionEmailItem.setValue(email)
}

// storage.local is readable by content scripts unless restricted (storage.session already is).
// Firefox has no setAccessLevel.
export async function restrictStorageToExtensionPages(): Promise<void> {
  const localArea: Partial<Pick<typeof browser.storage.local, 'setAccessLevel'>> =
    browser.storage.local
  await localArea.setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' })
}
