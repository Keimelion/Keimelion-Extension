import { beforeEach, describe, expect, it, vi } from 'vitest'
import { browser } from 'wxt/browser'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { SESSION_USER, USER_FIXTURE, errorResponse, jsonResponse, mockFetch } from '@/test/api-mock'
import {
  clearSession,
  readAccessToken,
  readExpiredSessionEmail,
  readSession,
  saveSession,
} from './auth-store'
import {
  getSessionState,
  login,
  logout,
  register,
  renewSession,
  updateSessionUser,
} from './session'
import { SessionStatuses } from './session-state'

const TOKENS = { accessToken: 'access-1', refreshToken: 'refresh-1' }
const ROTATED_TOKENS = { accessToken: 'access-2', refreshToken: 'refresh-2' }
const CREDENTIALS = { email: 'jane@example.com', password: 'secret' }
const SIGNED_IN = { status: SessionStatuses.SIGNED_IN, user: SESSION_USER }
const SIGNED_OUT = { status: SessionStatuses.SIGNED_OUT }
const SESSION_EXPIRED = { status: SessionStatuses.SESSION_EXPIRED, email: SESSION_USER.email }

let fetchMock: ReturnType<typeof mockFetch>

beforeEach(() => {
  fetchMock = mockFetch()
})

async function restartBrowser(): Promise<void> {
  await saveSession(TOKENS, SESSION_USER)
  await browser.storage.session.clear()
}

describe('login', () => {
  it('stores the session and signs in', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ...TOKENS, user: USER_FIXTURE }))

    expect(await login(CREDENTIALS)).toEqual({ isSuccess: true, state: SIGNED_IN })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://api.test/v1/auth/login')
    expect(await readAccessToken()).toBe('access-1')
    expect((await readSession())?.refreshToken).toBe('refresh-1')
  })

  it('returns the API error code and stores nothing when refused', async () => {
    fetchMock.mockResolvedValueOnce(errorResponse(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED))

    expect(await login(CREDENTIALS)).toEqual({
      isSuccess: false,
      errorCode: ErrorCode.UNAUTHORIZED,
      rejectedFields: [],
    })
    expect(await readSession()).toBeNull()
  })
})

describe('register', () => {
  const SIGNUP = { email: 'jane@example.com', password: 'a long secret', username: 'jane' }

  it('creates the account, stores its session and signs in', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ ...TOKENS, user: USER_FIXTURE }, HttpStatus.CREATED),
    )

    expect(await register(SIGNUP)).toEqual({ isSuccess: true, state: SIGNED_IN })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.test/v1/auth/register')
    expect(JSON.parse(init?.body as string)).toMatchObject(SIGNUP)
    expect(await readAccessToken()).toBe('access-1')
    expect((await readSession())?.refreshToken).toBe('refresh-1')
  })

  it('returns the API error code and stores nothing when the email is taken', async () => {
    fetchMock.mockResolvedValueOnce(errorResponse(ErrorCode.CONFLICT, HttpStatus.CONFLICT))

    expect(await register(SIGNUP)).toEqual({
      isSuccess: false,
      errorCode: ErrorCode.CONFLICT,
      rejectedFields: [],
    })
    expect(await readSession()).toBeNull()
  })

  it('returns the fields the API rejected', async () => {
    const issue = { path: 'username', message: 'invalid', code: 'invalid_format' }
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { code: ErrorCode.UNPROCESSABLE_ENTITY, message: 'invalid', metadata: { issues: [issue] } },
        HttpStatus.UNPROCESSABLE_ENTITY,
      ),
    )

    expect(await register(SIGNUP)).toMatchObject({
      isSuccess: false,
      rejectedFields: ['username'],
    })
  })
})

describe('getSessionState', () => {
  it('is signed out without a stored session, with no request', async () => {
    expect(await getSessionState()).toEqual(SIGNED_OUT)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('does not refresh when only the service worker restarted', async () => {
    await saveSession(TOKENS, SESSION_USER)

    expect(await getSessionState()).toEqual(SIGNED_IN)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('refreshes after a browser restart and stores the rotated refresh token', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(jsonResponse(ROTATED_TOKENS))

    expect(await getSessionState()).toEqual(SIGNED_IN)
    expect(await readAccessToken()).toBe('access-2')
    expect((await readSession())?.refreshToken).toBe('refresh-2')
  })

  it('spends the single-use refresh token once for concurrent callers', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(jsonResponse(ROTATED_TOKENS))

    const states = await Promise.all([getSessionState(), getSessionState()])

    expect(states).toEqual([SIGNED_IN, SIGNED_IN])
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it.each([
    [ErrorCode.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED],
    [ErrorCode.ACCOUNT_BANNED, HttpStatus.FORBIDDEN],
  ])('expires the session on %s', async (code, status) => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(errorResponse(code, status))

    expect(await getSessionState()).toEqual(SESSION_EXPIRED)
    expect(await readSession()).toBeNull()
  })

  it('keeps the session while the email is not verified', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(
      errorResponse(ErrorCode.EMAIL_NOT_VERIFIED, HttpStatus.FORBIDDEN),
    )

    expect(await getSessionState()).toEqual({
      status: SessionStatuses.EMAIL_NOT_VERIFIED,
      user: SESSION_USER,
    })
    expect((await readSession())?.refreshToken).toBe('refresh-1')
  })

  it.each([
    ['offline', () => Promise.reject(new TypeError('Failed to fetch'))],
    [
      'rate limited',
      () =>
        Promise.resolve(errorResponse(ErrorCode.RATE_LIMIT_EXCEEDED, HttpStatus.TOO_MANY_REQUESTS)),
    ],
    [
      'a server error',
      () =>
        Promise.resolve(errorResponse(ErrorCode.INTERNAL_ERROR, HttpStatus.INTERNAL_SERVER_ERROR)),
    ],
    [
      'a captive portal',
      () => Promise.resolve(new Response('<html>', { status: HttpStatus.FORBIDDEN })),
    ],
  ])('keeps the session when %s', async (_label, respond) => {
    await restartBrowser()
    fetchMock.mockImplementationOnce(respond)

    expect(await getSessionState()).toEqual({ status: SessionStatuses.UNREACHABLE })
    expect((await readSession())?.refreshToken).toBe('refresh-1')
  })

  it('remembers an expired session by its email only, with no new request', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(
      errorResponse(ErrorCode.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED),
    )

    expect(await getSessionState()).toEqual(SESSION_EXPIRED)
    expect(await readSession()).toBeNull()
    expect(await readAccessToken()).toBeNull()
    // Asked again, with no request: the expired session is remembered
    expect(await getSessionState()).toEqual(SESSION_EXPIRED)
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('forgets the expired session once logged in again', async () => {
    await restartBrowser()
    fetchMock
      .mockResolvedValueOnce(
        errorResponse(ErrorCode.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED),
      )
      .mockResolvedValueOnce(jsonResponse({ ...TOKENS, user: USER_FIXTURE }))
    await getSessionState()

    expect(await login(CREDENTIALS)).toEqual({ isSuccess: true, state: SIGNED_IN })
    expect(await readExpiredSessionEmail()).toBeNull()
  })

  it('does not restore a session logged out during the refresh', async () => {
    await restartBrowser()
    fetchMock.mockImplementationOnce(async () => {
      await clearSession()
      return jsonResponse(ROTATED_TOKENS)
    })

    expect(await getSessionState()).toEqual(SIGNED_OUT)
    expect(await readSession()).toBeNull()
    expect(await readAccessToken()).toBeNull()
  })

  it('does not clear a session opened during a refused refresh', async () => {
    await restartBrowser()
    fetchMock.mockImplementationOnce(async () => {
      await saveSession(ROTATED_TOKENS, SESSION_USER)
      return errorResponse(ErrorCode.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED)
    })

    expect(await renewSession()).toBe(true)
    expect((await readSession())?.refreshToken).toBe('refresh-2')
  })
})

describe('updateSessionUser', () => {
  it('keeps the refresh token of a renewal under way', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(jsonResponse(ROTATED_TOKENS))
    const user = { ...SESSION_USER, username: 'janet' }

    await Promise.all([renewSession(), updateSessionUser(user)])

    expect(await readSession()).toEqual({ refreshToken: 'refresh-2', user })
  })
})

describe('logout', () => {
  it('revokes both tokens and clears both storages', async () => {
    await saveSession(TOKENS, SESSION_USER)
    fetchMock.mockResolvedValueOnce(jsonResponse({ message: 'Logged out successfully' }))

    expect(await logout()).toEqual(SIGNED_OUT)

    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.test/v1/auth/logout')
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer access-1')
    expect(init?.body).toBe(JSON.stringify({ refreshToken: 'refresh-1' }))
    expect(await readSession()).toBeNull()
    expect(await readAccessToken()).toBeNull()
  })

  it('forgets an expired session', async () => {
    await restartBrowser()
    fetchMock.mockResolvedValueOnce(
      errorResponse(ErrorCode.INVALID_REFRESH_TOKEN, HttpStatus.UNAUTHORIZED),
    )
    await getSessionState()

    expect(await logout()).toEqual(SIGNED_OUT)
    expect(await getSessionState()).toEqual(SIGNED_OUT)
  })

  it('signs out locally when the API cannot be reached', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    await saveSession(TOKENS, SESSION_USER)
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    expect(await logout()).toEqual(SIGNED_OUT)
    expect(await readSession()).toBeNull()
  })
})
