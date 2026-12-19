import { beforeEach, describe, expect, it } from 'vitest'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { SESSION_USER, USER_FIXTURE, errorResponse, jsonResponse, mockFetch } from '@/test/api-mock'
import { readAccessToken, readSession, saveSession } from './auth-store'
import { handleWebAppMessage } from './web-app-message-handler'
import { WebAppMessageTypes } from './web-app-messages'

const WEB_APP = { origin: 'https://app.test' }
const CODE = 'c'.repeat(64)
const TOKENS = { accessToken: 'access-1', refreshToken: 'refresh-1' }
const STATUS_REQUEST = { type: WebAppMessageTypes.GET_SESSION_STATUS }
const OPEN_REQUEST = { type: WebAppMessageTypes.OPEN_SESSION, code: CODE }

let fetchMock: ReturnType<typeof mockFetch>

beforeEach(() => {
  fetchMock = mockFetch()
})

function send(message: unknown, sender: { origin?: string } = WEB_APP): Promise<unknown> {
  return new Promise((resolve) => {
    const isAnswering = handleWebAppMessage(message, sender, resolve)
    if (!isAnswering) resolve('ignored')
  })
}

describe('handleWebAppMessage', () => {
  it('ignores a page of another origin, or of another port of the web app host', async () => {
    expect(await send(STATUS_REQUEST, { origin: 'https://evil.test' })).toBe('ignored')
    expect(await send(STATUS_REQUEST, { origin: 'https://app.test:8443' })).toBe('ignored')
    expect(await send(STATUS_REQUEST, {})).toBe('ignored')
  })

  it('ignores an unknown or malformed message', async () => {
    expect(await send({ type: 'session/login' })).toBe('ignored')
    expect(await send({ type: WebAppMessageTypes.OPEN_SESSION, code: 'short' })).toBe('ignored')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('asks for a session only while signed out', async () => {
    expect(await send(STATUS_REQUEST)).toEqual({ needsSession: true })

    await saveSession(TOKENS, SESSION_USER)

    expect(await send(STATUS_REQUEST)).toEqual({ needsSession: false })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('trades the code for a session of its own and answers without any token', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ ...TOKENS, user: USER_FIXTURE }))

    expect(await send(OPEN_REQUEST)).toEqual({ isSignedIn: true })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(url).toBe('https://api.test/v1/auth/extension-codes/exchange')
    expect(JSON.parse(init?.body as string)).toEqual({ code: CODE })
    expect(await readAccessToken()).toBe('access-1')
    expect((await readSession())?.user.id).toBe(SESSION_USER.id)
  })

  it('stays signed out when the code is refused', async () => {
    fetchMock.mockResolvedValueOnce(
      errorResponse(ErrorCode.INVALID_EXTENSION_CODE, HttpStatus.BAD_REQUEST),
    )

    expect(await send(OPEN_REQUEST)).toEqual({ isSignedIn: false })
    expect(await readSession()).toBeNull()
  })

  it('keeps a session opened meanwhile and leaves the code unspent', async () => {
    await saveSession(TOKENS, SESSION_USER)

    expect(await send(OPEN_REQUEST)).toEqual({ isSignedIn: true })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('stays signed out when the API cannot be reached', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    expect(await send(OPEN_REQUEST)).toEqual({ isSignedIn: false })
  })
})
