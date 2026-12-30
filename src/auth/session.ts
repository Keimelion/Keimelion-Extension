import {
  ApiError,
  ClientErrorCode,
  createAuthClient,
  createHttpClient,
} from '@keimelion/sdk/client'
import type { AuthClient } from '@keimelion/sdk/client'
import { ErrorCode, HttpStatus } from '@keimelion/sdk/enums'
import type { LoginRequestInput, RegisterRequestInput } from '@keimelion/sdk/schemas'
import { env } from '@/config/env'
import {
  clearSession,
  expireSession,
  readAccessToken,
  readExpiredSessionEmail,
  readSession,
  saveSession,
  saveSessionUser,
} from './auth-store'
import type { SessionUser, StoredSession } from './auth-store'
import { SessionStatuses } from './session-state'
import type { AuthResult, SessionState } from './session-state'

// Background only: refresh tokens are single-use, so a single context may renew the session.

const AUTH_TIMEOUT_MS = 10_000

const publicAuthClient = createAuthClientWithToken(null)

let renewalInFlight: Promise<boolean> | null = null

export async function getSessionState(): Promise<SessionState> {
  const session = await readSession()
  if (session === null) return buildSignedOutState()
  if ((await readAccessToken()) !== null) return buildSignedInState(session)
  try {
    await renewSession()
  } catch (error: unknown) {
    if (hasErrorCode(error, ErrorCode.EMAIL_NOT_VERIFIED)) {
      return { status: SessionStatuses.EMAIL_NOT_VERIFIED, user: session.user }
    }
    return { status: SessionStatuses.UNREACHABLE }
  }
  const renewedSession = await readSession()
  if (renewedSession === null) return buildSignedOutState()
  return buildSignedInState(renewedSession)
}

export function login(input: LoginRequestInput): Promise<AuthResult> {
  return openSession(() => publicAuthClient.login(input))
}

export async function hasSession(): Promise<boolean> {
  return (await readSession()) !== null
}

// The web app's single-use code buys a session of the extension's own, as a login. A session
// opened meanwhile is kept: the code is then left unspent.
export async function openSessionFromCode(code: string): Promise<boolean> {
  if (await hasSession()) return true
  const result = await openSession(() => publicAuthClient.exchangeExtensionCode({ code }))
  return result.isSuccess
}

// The API answers a signup with a session, as a login: the new user is signed in at once.
export function register(input: RegisterRequestInput): Promise<AuthResult> {
  return openSession(() => publicAuthClient.register(input))
}

async function openSession(request: () => ReturnType<AuthClient['login']>): Promise<AuthResult> {
  try {
    const { user, ...tokens } = await request()
    await saveSession(tokens, user)
    return { isSuccess: true, state: await getSessionState() }
  } catch (error: unknown) {
    if (!(error instanceof ApiError)) throw error
    return {
      isSuccess: false,
      errorCode: error.code,
      rejectedFields: error.issues.map((issue) => issue.path),
    }
  }
}

// Signs out locally first, so it also works offline; the server-side revocation is best effort.
export async function logout(): Promise<SessionState> {
  const [session, accessToken] = await Promise.all([readSession(), readAccessToken()])
  await clearSession()
  if (session !== null && accessToken !== null) {
    await revokeTokens(accessToken, session.refreshToken)
  }
  return { status: SessionStatuses.SIGNED_OUT }
}

// Resolves whether the session is usable again. Throws, keeping the session, when the API refuses
// it only for now; a definitive refusal clears it, keeping its email, and resolves false.
export function renewSession(): Promise<boolean> {
  renewalInFlight ??= executeRenewal().finally(() => {
    renewalInFlight = null
  })
  return renewalInFlight
}

// Keeps the user as the API last returned it. Waits for a renewal under way: writing the session
// back while it rotates the refresh token would restore the spent one.
export async function updateSessionUser(user: SessionUser): Promise<void> {
  await renewalInFlight?.catch(() => false)
  await saveSessionUser(user)
}

async function executeRenewal(): Promise<boolean> {
  const session = await readSession()
  if (session === null) return false
  const { refreshToken, user } = session
  try {
    const tokens = await publicAuthClient.refresh({ refreshToken })
    if (await isSessionReplaced(refreshToken)) return await hasAccessToken()
    await saveSession(tokens, user)
    return true
  } catch (error: unknown) {
    if (await isSessionReplaced(refreshToken)) return hasAccessToken()
    if (hasErrorCode(error, ErrorCode.EMAIL_NOT_VERIFIED) || isTransientFailure(error)) throw error
    await expireSession(user.email)
    return false
  }
}

// A logout or a login that happened during the refresh wins over its outcome.
async function isSessionReplaced(attemptedRefreshToken: string): Promise<boolean> {
  return (await readSession())?.refreshToken !== attemptedRefreshToken
}

async function hasAccessToken(): Promise<boolean> {
  return (await readAccessToken()) !== null
}

async function revokeTokens(accessToken: string, refreshToken: string): Promise<void> {
  try {
    await createAuthClientWithToken(accessToken).logout({ refreshToken })
  } catch (error: unknown) {
    console.warn('Session revocation failed', error instanceof ApiError ? error.code : error)
  }
}

function createAuthClientWithToken(accessToken: string | null): AuthClient {
  return createAuthClient(
    createHttpClient({
      baseUrl: env.WXT_API_URL,
      timeoutMs: AUTH_TIMEOUT_MS,
      getToken: () => accessToken,
    }),
  )
}

async function buildSignedOutState(): Promise<SessionState> {
  const expiredEmail = await readExpiredSessionEmail()
  if (expiredEmail === null) return { status: SessionStatuses.SIGNED_OUT }
  return { status: SessionStatuses.SESSION_EXPIRED, email: expiredEmail }
}

function buildSignedInState(session: StoredSession): SessionState {
  return { status: SessionStatuses.SIGNED_IN, user: session.user }
}

function hasErrorCode(error: unknown, code: ErrorCode): boolean {
  return error instanceof ApiError && error.code === code
}

function isTransientFailure(error: unknown): boolean {
  if (!(error instanceof ApiError)) return true
  return (
    // Not from the API: a captive portal or a proxy answered, whatever the status
    error.code === ClientErrorCode.INVALID_RESPONSE ||
    error.status < HttpStatus.BAD_REQUEST ||
    error.status === HttpStatus.TOO_MANY_REQUESTS ||
    error.status >= HttpStatus.INTERNAL_SERVER_ERROR
  )
}
