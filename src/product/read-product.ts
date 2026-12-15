import {
  MAX_ITEM_NAME_LENGTH,
  itemGtinSchema,
  itemImageUrlSchema,
  itemSourceUrlSchema,
  scrapedPriceSchema,
  supportedCurrencyEnum,
} from '@keimelion/sdk/schemas'
import { EMPTY_PAGE_PRODUCT } from './readers/reader.types'
import { SITE_READERS, selectReaders } from './readers/readers.registry'
import type { PageProduct, ProductReader, SiteProductReader } from './readers/reader.types'
import type { ProductDraft } from './product-draft'

const WHITESPACE_REGEX = /\s+/g

// Reads the product of a rendered page with the readers chosen for it (readers.registry.ts). Each
// field comes from the first reader giving a value the API accepts; the rest are dropped, never
// sent. Pure: it only reads `document`, so the injected script and the tests run the same code.
export function readProduct(
  document: Document,
  pageUrl: string,
  siteReaders: readonly SiteProductReader[] = SITE_READERS,
): ProductDraft {
  const found = selectReaders(pageUrl, siteReaders).map((reader) =>
    runReader(reader, document, pageUrl),
  )
  const offer = pickOffer(found)
  return {
    name: pickName(found),
    imageUrl: pickParsed(found, (product) =>
      itemImageUrlSchema.safeParse(resolveUrl(product.image, pageUrl)),
    ),
    price: offer?.price ?? null,
    currency: offer?.currency ?? null,
    gtin: pickParsed(found, (product) => itemGtinSchema.safeParse(product.gtin)),
    sourceUrl: readSourceUrl(pageUrl),
  }
}

// A reader that throws (a shop changed its page) counts as finding nothing: the others still run.
function runReader(reader: ProductReader, document: Document, pageUrl: string): PageProduct {
  try {
    return reader.read(document, pageUrl)
  } catch {
    return EMPTY_PAGE_PRODUCT
  }
}

function pickName(found: PageProduct[]): string | null {
  for (const product of found) {
    const name = product.name?.replace(WHITESPACE_REGEX, ' ').trim() ?? ''
    if (name !== '') return Array.from(name).slice(0, MAX_ITEM_NAME_LENGTH).join('')
  }
  return null
}

// Price and currency come from the same reader: a price is never paired with another reader's
// currency.
function pickOffer(found: PageProduct[]): Pick<ProductDraft, 'price' | 'currency'> | null {
  for (const product of found) {
    const price = scrapedPriceSchema.safeParse(product.price)
    const currency = supportedCurrencyEnum.safeParse(product.currency?.trim().toUpperCase())
    if (price.success && currency.success) return { price: price.data, currency: currency.data }
  }
  return null
}

function pickParsed<T>(
  found: PageProduct[],
  parse: (product: PageProduct) => { success: true; data: T } | { success: false },
): T | null {
  for (const product of found) {
    const parsed = parse(product)
    if (parsed.success) return parsed.data
  }
  return null
}

function readSourceUrl(pageUrl: string): string | null {
  const parsed = itemSourceUrlSchema.safeParse(pageUrl)
  return parsed.success ? parsed.data : null
}

function resolveUrl(value: string | null, pageUrl: string): string | null {
  if (value === null) return null
  try {
    return new URL(value.trim(), pageUrl).href
  } catch {
    return null
  }
}
