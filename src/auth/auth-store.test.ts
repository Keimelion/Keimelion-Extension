import { describe, expect, it } from 'vitest'
import { browser } from 'wxt/browser'
import { AVATAR_URLS, SESSION_USER } from '@/test/api-mock'
import {
  clearSession,
  readAccessToken,
  readSession,
  saveSession,
  saveSessionUser,
} from './auth-store'

const TOKENS = { accessToken: 'access-1', refreshToken: 'refresh-1' }

describe('auth-store', () => {
  it('reads nothing before a login', async () => {
    expect(await readSession()).toBeNull()
    expect(await readAccessToken()).toBeNull()
  })

  it('never writes the access token to the persistent storage', async () => {
    await saveSession(TOKENS, SESSION_USER)

    expect(await browser.storage.local.get()).toEqual({
      session: { refreshToken: 'refresh-1', user: SESSION_USER },
    })
    expect(await browser.storage.session.get()).toEqual({ accessToken: 'access-1' })
  })

  it('only keeps the declared user fields', async () => {
    const userWithExtraFields = { ...SESSION_USER, role: 'user' }
    await saveSession(TOKENS, userWithExtraFields)

    expect((await readSession())?.user).toEqual(SESSION_USER)
  })

  it('ignores a stored session that does not match the expected shape', async () => {
    await browser.storage.local.set({ session: { refreshToken: '' } })

    expect(await readSession()).toBeNull()
  })

  it('keeps a session stored before the picture was', async () => {
    const { id, email, username } = SESSION_USER
    await browser.storage.local.set({
      session: { refreshToken: 'refresh-1', user: { id, email, username } },
    })

    expect(await readSession()).toEqual({ refreshToken: 'refresh-1', user: SESSION_USER })
  })

  it('updates the user of the session, never of another one', async () => {
    const user = { ...SESSION_USER, avatar: { urls: AVATAR_URLS } }
    await saveSessionUser(user)
    expect(await readSession()).toBeNull()

    await saveSession(TOKENS, SESSION_USER)
    await saveSessionUser({ ...user, id: '9d2e8f10-3b4c-4d5e-8f60-718293a4b5c6' })
    expect((await readSession())?.user).toEqual(SESSION_USER)

    await saveSessionUser(user)
    expect(await readSession()).toEqual({ refreshToken: 'refresh-1', user })
  })

  it('clears both storages', async () => {
    await saveSession(TOKENS, SESSION_USER)
    await clearSession()

    expect(await browser.storage.local.get()).toEqual({})
    expect(await browser.storage.session.get()).toEqual({})
  })
})
