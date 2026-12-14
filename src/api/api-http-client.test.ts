import { describe, expect, it } from 'vitest'
import { createUsersClient } from '@keimelion/sdk/client'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import { saveSession } from '@/src/auth/auth-store'
import {
  SESSION_USER,
  USER_FIXTURE,
  errorResponse,
  jsonResponse,
  mockFetch,
} from '@/src/test/api-mock'
import { apiHttpClient } from './api-http-client'

describe('apiHttpClient', () => {
  it('renews the session on a 401 and replays the request', async () => {
    await saveSession({ accessToken: 'expired', refreshToken: 'refresh-1' }, SESSION_USER)
    const fetchMock = mockFetch()
      .mockResolvedValueOnce(errorResponse(ErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED))
      .mockResolvedValueOnce(jsonResponse({ accessToken: 'access-2', refreshToken: 'refresh-2' }))
      .mockResolvedValueOnce(jsonResponse({ user: USER_FIXTURE }))

    const { user } = await createUsersClient(apiHttpClient).getProfile()

    expect(user.email).toBe(USER_FIXTURE.email)
    const replayHeaders = new Headers(fetchMock.mock.calls[2]?.[1].headers)
    expect(replayHeaders.get('Authorization')).toBe('Bearer access-2')
  })
})
