import { translate } from '@/lib/i18n/messages'

// The language the messages are shown in, so a date never mixes with another language's text.
function readLocale(): string {
  return translate('common.locale')
}

// `amount` is a price of the API contract ("1299.99"). A language tag is never invalid here: it
// comes from the locale files.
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
