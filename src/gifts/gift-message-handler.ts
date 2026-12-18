import { GiftMessageTypes, giftMessageSchema } from './gift-messages'
import type { GiftMessage } from './gift-messages'
import { addGift, createList, getListOptions, removeGift, setGiftQuantity } from './gifts'
import type { GiftResult } from './gift-results'

type SendResponse = (response?: unknown) => void

// Returning true keeps the channel open for the asynchronous reply.
export function handleGiftMessage(
  message: unknown,
  _sender: unknown,
  sendResponse: SendResponse,
): boolean {
  const parsed = giftMessageSchema.safeParse(message)
  if (!parsed.success) return false
  void reply(parsed.data, sendResponse)
  return true
}

async function reply(message: GiftMessage, sendResponse: SendResponse): Promise<void> {
  try {
    sendResponse(await dispatch(message))
  } catch (error: unknown) {
    console.error('Gift message failed', message.type, error)
    sendResponse(null)
  }
}

function dispatch(message: GiftMessage): Promise<GiftResult<unknown>> {
  switch (message.type) {
    case GiftMessageTypes.GET_LISTS:
      return getListOptions()
    case GiftMessageTypes.CREATE_LIST:
      return createList(message.list)
    case GiftMessageTypes.ADD:
      return addGift(message.listId, message.product, message.photo)
    case GiftMessageTypes.SET_QUANTITY:
      return setGiftQuantity(message.listItemId, message.quantityDesired)
    case GiftMessageTypes.REMOVE:
      return removeGift(message.listItemId)
  }
}
