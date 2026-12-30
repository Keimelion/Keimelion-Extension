import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { readSession, saveSession } from '@/auth/auth-store'
import {
  AVATAR_FIXTURE,
  AVATAR_URLS,
  SESSION_USER,
  USER_FIXTURE,
  errorResponse,
  jsonResponse,
  mockFetch,
} from '@/test/api-mock'
import { getAccount, saveAccountLocale } from './account'

const PROFILE_PATH = '/v1/users/me'

describe('account', () => {
  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await saveSession({ accessToken: 'access-1', refreshToken: 'refresh-1' }, SESSION_USER)
  })

  it('reads the account and keeps its current picture in the session', async () => {
    const fetchMock = mockFetch().mockResolvedValue(
      jsonResponse({ user: { ...USER_FIXTURE, locale: 'fr', avatar: AVATAR_FIXTURE } }),
    )

    expect(await getAccount()).toMatchObject({
      locale: 'fr',
      user: { avatar: { urls: AVATAR_URLS } },
    })
    expect(await readSession()).toEqual({
      refreshToken: 'refresh-1',
      user: { ...SESSION_USER, avatar: { urls: AVATAR_URLS } },
    })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(new URL(url ?? '').pathname).toBe(PROFILE_PATH)
    expect(init?.method).toBe('GET')
  })

  it('gives null when the account cannot be read', async () => {
    mockFetch().mockRejectedValue(new TypeError('Failed to fetch'))

    expect(await getAccount()).toBeNull()
  })

  it('saves the language in the account, and nothing else', async () => {
    const fetchMock = mockFetch().mockResolvedValue(
      jsonResponse({ user: { ...USER_FIXTURE, locale: 'fr' } }),
    )

    expect(await saveAccountLocale('fr')).toBe(true)
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(new URL(url ?? '').pathname).toBe(PROFILE_PATH)
    expect(init?.method).toBe('PATCH')
    expect(init?.body).toBe(JSON.stringify({ locale: 'fr' }))
  })

  it('tells when the account refused the language', async () => {
    mockFetch().mockResolvedValue(
      errorResponse(ErrorCode.INTERNAL_ERROR, HttpStatus.INTERNAL_SERVER_ERROR),
    )

    expect(await saveAccountLocale('fr')).toBe(false)
  })
})
