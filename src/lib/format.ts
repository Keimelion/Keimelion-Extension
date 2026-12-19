import { readLocale } from '@/lib/i18n/locale'
import { translate } from '@/lib/i18n/messages'

// Formats follow the language of the messages, so a date never mixes with another language's text.

// `amount` is a price of the API contract ("1299.99").
export function formatPrice(amount: string, currency: string): string {
  return new Intl.NumberFormat(readLocale(), { style: 'currency', currency }).format(Number(amount))
}

export function formatCurrencySymbol(currency: string): string {
  const parts = new Intl.NumberFormat(readLocale(), {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
  }).formatToParts(0)
  return parts.find((part) => part.type === 'currency')?.value ?? currency
}

// `date` is a calendar day ("2027-06-14"): read and shown in UTC, it never shifts by a day.
export function formatDay(date: string): string {
  return new Intl.DateTimeFormat(readLocale(), { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  )
}

export function formatGiftCount(count: number): string {
  const isSingular = new Intl.PluralRules(readLocale()).select(count) === 'one'
  return translate(isSingular ? 'gift.list_count_one' : 'gift.list_count_other', { count })
}
