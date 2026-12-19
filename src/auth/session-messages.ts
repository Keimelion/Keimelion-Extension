import { loginRequestSchema, registerRequestSchema } from '@keimelion/sdk/schemas'
import type { LoginRequestInput, RegisterRequestInput } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { z } from 'zod'
import type { AuthResult, SessionState } from './session-state'

export const SessionMessageTypes = {
  GET_STATE: 'session/get-state',
  LOGIN: 'session/login',
  REGISTER: 'session/register',
  LOGOUT: 'session/logout',
} as const

// Replies never carry a token: only the background reads them.
export const sessionMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(SessionMessageTypes.GET_STATE) }),
  z.object({ type: z.literal(SessionMessageTypes.LOGIN), input: loginRequestSchema }),
  z.object({ type: z.literal(SessionMessageTypes.REGISTER), input: registerRequestSchema }),
  z.object({ type: z.literal(SessionMessageTypes.LOGOUT) }),
])

// What the popup sends, and what the background reads once the schema has parsed it
export type SessionRequest = z.input<typeof sessionMessageSchema>
export type SessionMessage = z.output<typeof sessionMessageSchema>

export function requestSessionState(): Promise<SessionState> {
  return browser.runtime.sendMessage<SessionRequest, SessionState>({
    type: SessionMessageTypes.GET_STATE,
  })
}

export function requestLogin(input: LoginRequestInput): Promise<AuthResult> {
  return browser.runtime.sendMessage<SessionRequest, AuthResult>({
    type: SessionMessageTypes.LOGIN,
    input,
  })
}

export function requestRegister(input: RegisterRequestInput): Promise<AuthResult> {
  return browser.runtime.sendMessage<SessionRequest, AuthResult>({
    type: SessionMessageTypes.REGISTER,
    input,
  })
}

export function requestLogout(): Promise<SessionState> {
  return browser.runtime.sendMessage<SessionRequest, SessionState>({
    type: SessionMessageTypes.LOGOUT,
  })
}
