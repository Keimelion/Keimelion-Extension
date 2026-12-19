import { useSyncExternalStore } from 'react'
import type { MessageId, MessageValues } from './messages'
import { chosenMessages, translate } from './messages'

// Same signature as Keimelion-Web's useTranslate, so components copied from it work unchanged.
// Subscribing re-renders the component when the user picks another language.
export type TranslateFn = (id: MessageId, values?: MessageValues) => string

export function useTranslate(): TranslateFn {
  useSyncExternalStore(chosenMessages.subscribe, chosenMessages.get)
  return translate
}
