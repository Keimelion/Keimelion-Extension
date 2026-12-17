import { listsCreateRequestSchema } from '@keimelion/sdk/schemas'
import type { ListsCreateRequestParsed } from '@keimelion/sdk/schemas'
import type { MessageId } from '@/lib/i18n/messages'

// What the user fills in, checked with the SDK create-list schema when it is sent.
export interface NewListValues {
  title: string
  occasionTypeId: string | null
  // YYYY-MM-DD, empty without a date
  eventDate: string
}

export interface NewListErrors {
  title: MessageId | null
  occasion: MessageId | null
  eventDate: MessageId | null
}

export const EMPTY_NEW_LIST: NewListValues = { title: '', occasionTypeId: null, eventDate: '' }

export const NO_NEW_LIST_ERRORS: NewListErrors = { title: null, occasion: null, eventDate: null }

export type NewListRequestResult =
  { isValid: true; list: ListsCreateRequestParsed } | { isValid: false; errors: NewListErrors }

export function buildNewListRequest(values: NewListValues): NewListRequestResult {
  const parsed = listsCreateRequestSchema.safeParse({
    title: values.title,
    occasionTypeId: values.occasionTypeId ?? undefined,
    eventDate: values.eventDate === '' ? undefined : values.eventDate,
  })
  if (parsed.success) return { isValid: true, list: parsed.data }
  const rejectedFields = parsed.error.issues.map((issue) => issue.path.join('.'))
  return { isValid: false, errors: describeRejectedListFields(rejectedFields) }
}

// From the fields of the API contract to the messages shown under the inputs.
export function describeRejectedListFields(fields: readonly string[]): NewListErrors {
  return {
    title: fields.includes('title') ? 'new_list.name_invalid' : null,
    occasion: fields.includes('occasionTypeId') ? 'new_list.occasion_invalid' : null,
    eventDate: fields.includes('eventDate') ? 'new_list.date_invalid' : null,
  }
}

export function hasNewListErrors(errors: NewListErrors): boolean {
  return Object.values(errors).some((error) => error !== null)
}
