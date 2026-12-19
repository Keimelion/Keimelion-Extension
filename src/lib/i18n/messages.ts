import { browser } from 'wxt/browser'
import { createExternalStore } from '@/lib/external-store'
import type enMessages from '../../../public/_locales/en/messages.json'

// Message ids follow Keimelion-Web (`common.stepper.increase`). browser.i18n keys only allow
// letters, digits and `_`, so each `.` is stored as `__` in public/_locales/*/messages.json.
const ID_SEPARATOR = '.'
const KEY_SEPARATOR = '__'

type KeyToId<Key extends string> = Key extends `${infer Head}${typeof KEY_SEPARATOR}${infer Tail}`
  ? `${Head}${typeof ID_SEPARATOR}${KeyToId<Tail>}`
  : Key

type MessageKey = keyof typeof enMessages

export type LocaleMessages = Readonly<Record<MessageKey, { message: string }>>

// null: the messages of the browser's language, through browser.i18n (see locale.ts).
export const chosenMessages = createExternalStore<LocaleMessages | null>(null)

export type MessageId = KeyToId<MessageKey>

export type MessageValues = Readonly<Record<string, string | number>>

// `{name}` placeholders, as in the web app's messages.
const PLACEHOLDER_PATTERN = /\{(\w+)\}/g

export function toMessageKey(id: MessageId): MessageKey {
  // KeyToId is the exact inverse of this replacement
  return id.replaceAll(ID_SEPARATOR, KEY_SEPARATOR) as MessageKey
}

export function formatMessage(message: string, values: MessageValues | undefined): string {
  if (values === undefined) return message
  return message.replace(PLACEHOLDER_PATTERN, (placeholder, name: string) => {
    const value = values[name]
    return value === undefined ? placeholder : String(value)
  })
}

export function readMessage(id: MessageId): string {
  const key = toMessageKey(id)
  return chosenMessages.get()?.[key].message ?? browser.i18n.getMessage(key)
}

export function translate(id: MessageId, values?: MessageValues): string {
  return formatMessage(readMessage(id), values)
}
