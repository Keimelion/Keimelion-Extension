import { DEFAULT_SOURCE_CURRENCY, scrapedPriceSchema } from '@keimelion/sdk/schemas'
import { listsAddProductRequestSchema } from '@keimelion/sdk/schemas'
import type { ListsAddProductRequestParsed } from '@keimelion/sdk/schemas'
import type { MessageId } from '@/lib/i18n/messages'
import { ErrorCode } from '@keimelion/sdk/enums'
import { PhotoProblems } from '@/gifts/gift-photo'
import type { PhotoProblem } from '@/gifts/gift-photo'
import type { ProductDraft } from '@/product/product-draft'

// What the user edits, as typed. Checked with the SDK add-product schema when it is sent.
export interface GiftValues {
  name: string
  price: string
  currency: string
  sourceUrl: string
  imageUrl: string | null
  // A data URL picked by the user, only when the page gave no image
  photo: string | null
  gtin: string | null
  note: string
  quantity: number
}

export interface GiftErrors {
  photo: MessageId | null
  name: MessageId | null
  price: MessageId | null
  sourceUrl: MessageId | null
  note: MessageId | null
}

export const NO_GIFT_ERRORS: GiftErrors = {
  photo: null,
  name: null,
  price: null,
  sourceUrl: null,
  note: null,
}

export type GiftRequestResult =
  { isValid: true; product: ListsAddProductRequestParsed } | { isValid: false; errors: GiftErrors }

export function toGiftValues(draft: ProductDraft | null): GiftValues {
  return {
    name: draft?.name ?? '',
    price: draft?.price ?? '',
    currency: draft?.currency ?? DEFAULT_SOURCE_CURRENCY,
    sourceUrl: draft?.sourceUrl ?? '',
    imageUrl: draft?.imageUrl ?? null,
    photo: null,
    gtin: draft?.gtin ?? null,
    note: '',
    quantity: 1,
  }
}

// Any page has a title and often a picture: only a price or a product code tells a product. Without
// one, the user checks what was read in the form before adding it.
export function isCompleteProduct(draft: ProductDraft): boolean {
  return draft.name !== null && (draft.price !== null || draft.gtin !== null)
}

export function buildGiftRequest(values: GiftValues): GiftRequestResult {
  // Typed prices come in the same spellings as the shops' ("89,00", "1 299,99").
  const price = scrapedPriceSchema.safeParse(values.price)
  const isPriceInvalid = values.price.trim() !== '' && !price.success
  const parsed = listsAddProductRequestSchema.safeParse({
    name: values.name,
    price: price.data,
    currency: values.currency,
    sourceUrl: blankToUndefined(values.sourceUrl),
    imageUrl: values.photo === null ? (values.imageUrl ?? undefined) : undefined,
    gtin: values.gtin ?? undefined,
    creatorNote: blankToUndefined(values.note),
    quantityDesired: values.quantity,
  })
  if (parsed.success && !isPriceInvalid) return { isValid: true, product: parsed.data }
  const rejectedFields = (parsed.error?.issues ?? []).map((issue) => issue.path.join('.'))
  return {
    isValid: false,
    errors: describeRejectedFields([...rejectedFields, ...(isPriceInvalid ? ['price'] : [])]),
  }
}

// From the fields of the API contract to the messages shown under the inputs.
export function describeRejectedFields(fields: readonly string[]): GiftErrors {
  return {
    photo: null,
    name: fields.includes('name') ? 'gift.name_invalid' : null,
    price: fields.includes('price') ? 'gift.price_invalid' : null,
    sourceUrl: fields.includes('sourceUrl') ? 'gift.link_invalid' : null,
    note: fields.includes('creatorNote') ? 'gift.note_invalid' : null,
  }
}

const PHOTO_PROBLEM_MESSAGES: Readonly<Record<PhotoProblem, MessageId>> = {
  [PhotoProblems.INVALID_TYPE]: 'gift.photo_invalid_type',
  [PhotoProblems.TOO_LARGE]: 'gift.photo_too_large',
}

export function describePhotoProblem(problem: PhotoProblem): MessageId {
  return PHOTO_PROBLEM_MESSAGES[problem]
}

// The API checks the photo again: its refusals show under the photo too.
export function describePhotoFailure(errorCode: string): MessageId | null {
  switch (errorCode) {
    case ErrorCode.INVALID_IMAGE_TYPE:
      return 'gift.photo_invalid_type'
    case ErrorCode.PAYLOAD_TOO_LARGE:
      return 'gift.photo_too_large'
    case ErrorCode.INVALID_IMAGE:
      return 'gift.photo_unreadable'
    default:
      return null
  }
}

export function hasGiftErrors(errors: GiftErrors): boolean {
  return Object.values(errors).some((error) => error !== null)
}

function blankToUndefined(value: string): string | undefined {
  const text = value.trim()
  return text === '' ? undefined : text
}
