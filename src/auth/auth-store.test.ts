import { describe, expect, it } from 'vitest'
import { browser } from 'wxt/browser'
import { SESSION_USER } from '@/src/test/api-mock'
import { clearSession, readAccessToken, readSession, saveSession } from './auth-store'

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
    const userWithExtraFields = { ...SESSION_USER, firstName: 'Jane' }
    await saveSession(TOKENS, userWithExtraFields)

    expect((await readSession())?.user).toEqual(SESSION_USER)
  })

  it('ignores a stored session that does not match the expected shape', async () => {
    await browser.storage.local.set({ session: { refreshToken: '' } })

    expect(await readSession()).toBeNull()
  })

  it('clears both storages', async () => {
    await saveSession(TOKENS, SESSION_USER)
    await clearSession()

    expect(await browser.storage.local.get()).toEqual({})
    expect(await browser.storage.session.get()).toEqual({})
  })
})
