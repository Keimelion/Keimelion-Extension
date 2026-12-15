import { loginRequestSchema } from '@keimelion/sdk/schemas'
import type { LoginRequestInput } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { z } from 'zod'
import type { LoginResult, SessionState } from './session-state'

export const SessionMessageTypes = {
  GET_STATE: 'session/get-state',
  LOGIN: 'session/login',
  LOGOUT: 'session/logout',
} as const

// Replies never carry a token: only the background reads them.
export const sessionMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(SessionMessageTypes.GET_STATE) }),
  z.object({ type: z.literal(SessionMessageTypes.LOGIN), input: loginRequestSchema }),
  z.object({ type: z.literal(SessionMessageTypes.LOGOUT) }),
])

export type SessionMessage = z.output<typeof sessionMessageSchema>

export function requestSessionState(): Promise<SessionState> {
  return browser.runtime.sendMessage<SessionMessage, SessionState>({
    type: SessionMessageTypes.GET_STATE,
  })
}

export function requestLogin(input: LoginRequestInput): Promise<LoginResult> {
  return browser.runtime.sendMessage<SessionMessage, LoginResult>({
    type: SessionMessageTypes.LOGIN,
    input,
  })
}

export function requestLogout(): Promise<SessionState> {
  return browser.runtime.sendMessage<SessionMessage, SessionState>({
    type: SessionMessageTypes.LOGOUT,
  })
}
