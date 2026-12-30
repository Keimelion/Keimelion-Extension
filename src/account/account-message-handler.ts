import { getAccount, saveAccountLocale } from './account'
import { AccountMessageTypes, accountMessageSchema } from './account-messages'
import type { Account, AccountMessage } from './account-messages'

type SendResponse = (response?: unknown) => void

// Returning true keeps the channel open for the asynchronous reply.
export function handleAccountMessage(
  message: unknown,
  _sender: unknown,
  sendResponse: SendResponse,
): boolean {
  const parsed = accountMessageSchema.safeParse(message)
  if (!parsed.success) return false
  void reply(parsed.data, sendResponse)
  return true
}

async function reply(message: AccountMessage, sendResponse: SendResponse): Promise<void> {
  try {
    sendResponse(await dispatch(message))
  } catch (error: unknown) {
    console.error('Account message failed', message.type, error)
    sendResponse(null)
  }
}

function dispatch(message: AccountMessage): Promise<Account | boolean | null> {
  switch (message.type) {
    case AccountMessageTypes.GET_ACCOUNT:
      return getAccount()
    case AccountMessageTypes.SAVE_LOCALE:
      return saveAccountLocale(message.locale)
  }
}
