import { env } from '@/config/env'
import { hasSession, openSessionFromCode } from './session'
import { WebAppMessageTypes, webAppMessageSchema } from './web-app-messages'
import type { OpenSessionReply, SessionStatusReply, WebAppMessage } from './web-app-messages'

type SendResponse = (response?: unknown) => void

interface MessageSender {
  origin?: string
}

const WEB_APP_ORIGIN = new URL(env.WXT_WEB_APP_URL).origin

// externally_connectable matches every port of the web app host: the origin pins the port too.
export function handleWebAppMessage(
  message: unknown,
  sender: MessageSender,
  sendResponse: SendResponse,
): boolean {
  if (sender.origin !== WEB_APP_ORIGIN) return false
  const parsed = webAppMessageSchema.safeParse(message)
  if (!parsed.success) return false
  void reply(parsed.data, sendResponse)
  return true
}

async function reply(message: WebAppMessage, sendResponse: SendResponse): Promise<void> {
  try {
    sendResponse(await dispatch(message))
  } catch (error: unknown) {
    console.error('Web app message failed', message.type, error)
    sendResponse(null)
  }
}

async function dispatch(message: WebAppMessage): Promise<SessionStatusReply | OpenSessionReply> {
  switch (message.type) {
    case WebAppMessageTypes.GET_SESSION_STATUS:
      return { needsSession: !(await hasSession()) }
    case WebAppMessageTypes.OPEN_SESSION:
      return { isSignedIn: await openSessionFromCode(message.code) }
  }
}
