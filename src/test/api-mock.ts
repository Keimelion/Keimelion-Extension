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
  avatar: null,
}

export const AVATAR_URLS = {
  sm: 'https://images.test/avatar-sm.webp',
  md: 'https://images.test/avatar-md.webp',
  lg: 'https://images.test/avatar-lg.webp',
}

// As the API returns it
export const AVATAR_FIXTURE = {
  id: '7b1f4c3a-2d5e-4f60-8a71-9c0b1d2e3f4a',
  hash: 'hash',
  mime: 'image/webp',
  sizeBytes: 1024,
  width: 256,
  height: 256,
  createdAt: '2026-12-01T00:00:00.000Z',
  urls: AVATAR_URLS,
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
