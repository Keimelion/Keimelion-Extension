import type { SessionUser } from './auth-store'

export const SessionStatuses = {
  SIGNED_OUT: 'signed_out',
  SIGNED_IN: 'signed_in',
  // The verification grace period is over: the stored session works again once the email is verified.
  EMAIL_NOT_VERIFIED: 'email_not_verified',
  // The session could not be renewed for now (offline, rate limit, API down): it is kept.
  UNREACHABLE: 'unreachable',
} as const

export type SessionState =
  | { status: typeof SessionStatuses.SIGNED_OUT }
  | { status: typeof SessionStatuses.SIGNED_IN; user: SessionUser }
  | { status: typeof SessionStatuses.EMAIL_NOT_VERIFIED; user: SessionUser }
  | { status: typeof SessionStatuses.UNREACHABLE }

export type LoginResult = { isSuccess: true; state: SessionState } | LoginFailure

// An `ErrorCode` of the API or a `ClientErrorCode` of the SDK client.
export interface LoginFailure {
  isSuccess: false
  errorCode: string
}
