import { getSessionState, login, logout, register } from './session'
import { SessionMessageTypes, sessionMessageSchema } from './session-messages'
import type { SessionMessage } from './session-messages'
import type { AuthResult, SessionState } from './session-state'

type SendResponse = (response?: unknown) => void

// Returning true keeps the channel open for the asynchronous reply.
export function handleSessionMessage(
  message: unknown,
  _sender: unknown,
  sendResponse: SendResponse,
): boolean {
  const parsed = sessionMessageSchema.safeParse(message)
  if (!parsed.success) return false
  void reply(parsed.data, sendResponse)
  return true
}

async function reply(message: SessionMessage, sendResponse: SendResponse): Promise<void> {
  try {
    sendResponse(await dispatch(message))
  } catch (error: unknown) {
    console.error('Session message failed', message.type, error)
    sendResponse(null)
  }
}

function dispatch(message: SessionMessage): Promise<SessionState | AuthResult> {
  switch (message.type) {
    case SessionMessageTypes.GET_STATE:
      return getSessionState()
    case SessionMessageTypes.LOGIN:
      return login(message.input)
    case SessionMessageTypes.REGISTER:
      return register(message.input)
    case SessionMessageTypes.LOGOUT:
      return logout()
  }
}
