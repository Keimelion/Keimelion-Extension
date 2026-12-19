import { extensionCodeSchema } from '@keimelion/sdk/schemas'
import { z } from 'zod'

// Sent by the Keimelion web app (externally_connectable), never by the popup. Same types as
// Keimelion-Web's src/features/extension-session: a change goes to both repos.
export const WebAppMessageTypes = {
  GET_SESSION_STATUS: 'keimelion/get-session-status',
  OPEN_SESSION: 'keimelion/open-session',
} as const

export const webAppMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(WebAppMessageTypes.GET_SESSION_STATUS) }),
  z.object({ type: z.literal(WebAppMessageTypes.OPEN_SESSION), code: extensionCodeSchema }),
])

export type WebAppMessage = z.output<typeof webAppMessageSchema>

// Replies never carry a token: the web app only learns whether the extension is signed in.
export interface SessionStatusReply {
  needsSession: boolean
}

export interface OpenSessionReply {
  isSignedIn: boolean
}
