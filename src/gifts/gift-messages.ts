import { ClientErrorCode } from '@keimelion/sdk/client'
import {
  listsAddProductRequestSchema,
  listsCreateRequestSchema,
  quantityDesiredSchema,
} from '@keimelion/sdk/schemas'
import type { ListsAddProductRequestInput, ListsCreateRequestInput } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'
import { z } from 'zod'
import { photoDataUrlSchema } from './gift-photo'
import type { AddedGift, GiftResult, ListOption, ListOptions } from './gift-results'

export const GiftMessageTypes = {
  GET_LISTS: 'gifts/get-lists',
  CREATE_LIST: 'gifts/create-list',
  ADD: 'gifts/add',
  SET_QUANTITY: 'gifts/set-quantity',
  REMOVE: 'gifts/remove',
} as const

export const giftMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal(GiftMessageTypes.GET_LISTS) }),
  z.object({ type: z.literal(GiftMessageTypes.CREATE_LIST), list: listsCreateRequestSchema }),
  z.object({
    type: z.literal(GiftMessageTypes.ADD),
    listId: z.guid(),
    product: listsAddProductRequestSchema,
    // Never with product.imageUrl: the API takes one or the other
    photo: photoDataUrlSchema.nullable(),
  }),
  z.object({
    type: z.literal(GiftMessageTypes.SET_QUANTITY),
    listItemId: z.guid(),
    quantityDesired: quantityDesiredSchema,
  }),
  z.object({ type: z.literal(GiftMessageTypes.REMOVE), listItemId: z.guid() }),
])

// What the popup sends, and what the background reads once the schema has parsed it
export type GiftRequest = z.input<typeof giftMessageSchema>
export type GiftMessage = z.output<typeof giftMessageSchema>

export function requestLists(): Promise<GiftResult<ListOptions>> {
  return sendGiftRequest({ type: GiftMessageTypes.GET_LISTS })
}

export function requestCreateList(list: ListsCreateRequestInput): Promise<GiftResult<ListOption>> {
  return sendGiftRequest({ type: GiftMessageTypes.CREATE_LIST, list })
}

export function requestAddGift(
  listId: string,
  product: ListsAddProductRequestInput,
  photo: string | null,
): Promise<GiftResult<AddedGift>> {
  return sendGiftRequest({ type: GiftMessageTypes.ADD, listId, product, photo })
}

export function requestSetQuantity(
  listItemId: string,
  quantityDesired: number,
): Promise<GiftResult<null>> {
  return sendGiftRequest({ type: GiftMessageTypes.SET_QUANTITY, listItemId, quantityDesired })
}

export function requestRemoveGift(listItemId: string): Promise<GiftResult<null>> {
  return sendGiftRequest({ type: GiftMessageTypes.REMOVE, listItemId })
}

// Never rejects: the background replies null when it failed unexpectedly, and the message itself is
// refused when no background answers.
async function sendGiftRequest<T>(request: GiftRequest): Promise<GiftResult<T>> {
  const result = await browser.runtime
    .sendMessage<GiftRequest, GiftResult<T> | null>(request)
    .catch(() => null)
  return (
    result ?? {
      isSuccess: false,
      failure: {
        errorCode: ClientErrorCode.INVALID_RESPONSE,
        rejectedFields: [],
        existingItem: null,
      },
    }
  )
}
