import { vi } from 'vitest'
import type { Mock } from 'vitest'
import { HttpStatus } from '@keimelion/sdk/enums'
import type { ErrorCode } from '@keimelion/sdk/enums'
import type { UserDetailInput } from '@keimelion/sdk/schemas'

type FetchMock = Mock<(url: string, init: RequestInit) => Promise<Response>>

export const USER_FIXTURE: UserDetailInput = {
  id: '3f0c1d52-6a53-4c0e-9a0b-0d7c5a1f2b3c',
  email: 'jane@example.com',
  username: 'jane',
  firstName: null,
  lastName: null,
  authProvider: 'email',
  role: 'user',
  avatarImageId: null,
  avatar: null,
  isCgvAccepted: true,
  cgvAcceptedAt: null,
  isMarketingOptedIn: false,
  emailPreferences: { news: false, giftReserved: false },
  locale: 'en',
  defaultCurrency: 'EUR',
  emailVerifiedAt: null,
  emailVerificationDeadlineAt: null,
  lastActiveAt: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
}

export const SESSION_USER = {
  id: USER_FIXTURE.id,
  email: USER_FIXTURE.email,
  username: USER_FIXTURE.username,
}

// The real SDK client runs in the tests: only the network is replaced.
export function mockFetch(): FetchMock {
  const fetchMock: FetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

export function jsonResponse(body: unknown, status: number = HttpStatus.OK): Response {
  return Response.json(body, { status })
}

export function errorResponse(code: ErrorCode, status: number): Response {
  return jsonResponse({ code, message: code, metadata: {} }, status)
}
