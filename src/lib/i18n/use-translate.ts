import type { MessageId, MessageValues } from './messages'
import { translate } from './messages'

// Same signature as Keimelion-Web's useTranslate, so components copied from it work unchanged.
// browser.i18n follows the browser's language and needs no provider.
export type TranslateFn = (id: MessageId, values?: MessageValues) => string

export function useTranslate(): TranslateFn {
  return translate
}
