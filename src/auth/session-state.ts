import type { SessionUser } from './auth-store'

export const SessionStatuses = {
  SIGNED_OUT: 'signed_out',
  // The API refused the stored session for good (refresh token expired or revoked): log in again.
  SESSION_EXPIRED: 'session_expired',
  SIGNED_IN: 'signed_in',
  // The verification grace period is over: the stored session works again once the email is verified.
  EMAIL_NOT_VERIFIED: 'email_not_verified',
  // The session could not be renewed for now (offline, rate limit, API down): it is kept.
  UNREACHABLE: 'unreachable',
} as const

export type SessionState =
  | { status: typeof SessionStatuses.SIGNED_OUT }
  | { status: typeof SessionStatuses.SESSION_EXPIRED; email: string }
  | { status: typeof SessionStatuses.SIGNED_IN; user: SessionUser }
  | { status: typeof SessionStatuses.EMAIL_NOT_VERIFIED; user: SessionUser }
  | { status: typeof SessionStatuses.UNREACHABLE }

// The reply to a login or a signup.
export type AuthResult = { isSuccess: true; state: SessionState } | AuthFailure

export interface AuthFailure {
  isSuccess: false
  // An `ErrorCode` of the API or a `ClientErrorCode` of the SDK client.
  errorCode: string
  // Request fields the API rejected, from its validation issues
  rejectedFields: string[]
}
