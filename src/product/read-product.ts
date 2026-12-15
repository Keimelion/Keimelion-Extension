import {
  MAX_ITEM_NAME_LENGTH,
  itemGtinSchema,
  itemImageUrlSchema,
  itemSourceUrlSchema,
  scrapedPriceSchema,
  supportedCurrencyEnum,
} from '@keimelion/sdk/schemas'
import type { ProductDraft } from './product-draft'

// What one source of the page (JSON-LD, microdata, meta tags) says about the product, unchecked.
interface PageProduct {
  name: string | null
  image: string | null
  price: string | null
  currency: string | null
  gtin: string | null
}

const EMPTY_PAGE_PRODUCT: PageProduct = {
  name: null,
  image: null,
  price: null,
  currency: null,
  gtin: null,
}

type JsonObject = Record<string, unknown>

const PRODUCT_TYPE = 'Product'
const JSON_LD_SELECTOR = 'script[type="application/ld+json"]'
const MICRODATA_PRODUCT_SELECTOR = '[itemscope][itemtype*="schema.org/Product"]'
const MICRODATA_OFFER_SELECTOR = '[itemprop="offers"]'
const GTIN_PROPERTIES = ['gtin', 'gtin13', 'gtin14', 'gtin12', 'gtin8'] as const
// Bounds the walk through hostile or huge JSON-LD.
const MAX_JSON_LD_BLOCKS = 20
const MAX_JSON_LD_DEPTH = 5
const WHITESPACE_REGEX = /\s+/g

// Reads the product of a rendered page. Pure: it only reads `document`, so the injected script and
// the tests run the same code. Values the API would refuse are dropped, never sent.
export function readProduct(document: Document, pageUrl: string): ProductDraft {
  const sources = [
    readJsonLdProduct(document),
    readMicrodataProduct(document),
    readMetaProduct(document),
  ]
  const fallback: PageProduct = {
    ...EMPTY_PAGE_PRODUCT,
    name: readText(document.querySelector('h1')) ?? readText(document.querySelector('title')),
  }
  const offer = pickOffer(sources)
  return {
    name: pickName([...sources, fallback]),
    imageUrl: pickImageUrl(sources, pageUrl),
    price: offer?.price ?? null,
    currency: offer?.currency ?? null,
    gtin: pickParsed(sources, (source) => itemGtinSchema.safeParse(source.gtin)),
    sourceUrl: readSourceUrl(pageUrl),
  }
}

function pickName(sources: PageProduct[]): string | null {
  for (const source of sources) {
    const name = source.name?.replace(WHITESPACE_REGEX, ' ').trim() ?? ''
    if (name !== '') return Array.from(name).slice(0, MAX_ITEM_NAME_LENGTH).join('')
  }
  return null
}

function pickImageUrl(sources: PageProduct[], pageUrl: string): string | null {
  return pickParsed(sources, (source) =>
    itemImageUrlSchema.safeParse(resolveUrl(source.image, pageUrl)),
  )
}

// Price and currency come from the same source: a price is never paired with another source's
// currency.
function pickOffer(sources: PageProduct[]): Pick<ProductDraft, 'price' | 'currency'> | null {
  for (const source of sources) {
    const price = scrapedPriceSchema.safeParse(source.price)
    const currency = supportedCurrencyEnum.safeParse(source.currency?.trim().toUpperCase())
    if (price.success && currency.success) return { price: price.data, currency: currency.data }
  }
  return null
}

function pickParsed<T>(
  sources: PageProduct[],
  parse: (source: PageProduct) => { success: true; data: T } | { success: false },
): T | null {
  for (const source of sources) {
    const parsed = parse(source)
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

// --- JSON-LD ---

function readJsonLdProduct(document: Document): PageProduct {
  const blocks = Array.from(document.querySelectorAll(JSON_LD_SELECTOR)).slice(
    0,
    MAX_JSON_LD_BLOCKS,
  )
  for (const block of blocks) {
    const product = findJsonLdProduct(parseJson(block.textContent), 0)
    if (product !== null) return toPageProduct(product)
  }
  return EMPTY_PAGE_PRODUCT
}

function parseJson(text: string | null): unknown {
  if (text === null) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

// A Product may be the block itself, an entry of an array, of an @graph, or the mainEntity of a page.
function findJsonLdProduct(value: unknown, depth: number): JsonObject | null {
  if (depth > MAX_JSON_LD_DEPTH) return null
  if (Array.isArray(value)) {
    for (const entry of value) {
      const product = findJsonLdProduct(entry, depth + 1)
      if (product !== null) return product
    }
    return null
  }
  if (!isJsonObject(value)) return null
  if (hasProductType(value['@type'])) return value
  return (
    findJsonLdProduct(value['@graph'], depth + 1) ?? findJsonLdProduct(value.mainEntity, depth + 1)
  )
}

function hasProductType(type: unknown): boolean {
  if (Array.isArray(type)) return type.includes(PRODUCT_TYPE)
  return type === PRODUCT_TYPE
}

function toPageProduct(product: JsonObject): PageProduct {
  const offer = firstJsonObject(product.offers)
  return {
    name: readJsonText(product.name),
    image: readJsonImage(product.image),
    price: readJsonText(offer?.price) ?? readJsonText(offer?.lowPrice),
    currency: readJsonText(offer?.priceCurrency),
    gtin:
      GTIN_PROPERTIES.map((property) => readJsonText(product[property])).find(isPresent) ?? null,
  }
}

function readJsonImage(image: unknown): string | null {
  if (Array.isArray(image)) return readJsonImage(image[0])
  if (isJsonObject(image)) return readJsonText(image.url) ?? readJsonText(image.contentUrl)
  return readJsonText(image)
}

function firstJsonObject(value: unknown): JsonObject | null {
  if (Array.isArray(value)) return value.find(isJsonObject) ?? null
  return isJsonObject(value) ? value : null
}

function readJsonText(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  if (typeof value !== 'string') return null
  const text = value.trim()
  return text === '' ? null : text
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// --- Microdata ---

function readMicrodataProduct(document: Document): PageProduct {
  const product = document.querySelector(MICRODATA_PRODUCT_SELECTOR)
  if (product === null) return EMPTY_PAGE_PRODUCT
  const offer = product.querySelector(MICRODATA_OFFER_SELECTOR) ?? product
  return {
    name: readItemProp(product, 'name'),
    image: readItemProp(product, 'image'),
    price: readItemProp(offer, 'price') ?? readItemProp(offer, 'lowPrice'),
    currency: readItemProp(offer, 'priceCurrency'),
    gtin:
      GTIN_PROPERTIES.map((property) => readItemProp(product, property)).find(isPresent) ?? null,
  }
}

// The value of an itemprop: its content attribute, the URL of a link or image, or its text.
function readItemProp(scope: Element, property: string): string | null {
  const element = scope.querySelector(`[itemprop~="${property}"]`)
  if (element === null) return null
  const value =
    element.getAttribute('content') ??
    element.getAttribute('src') ??
    element.getAttribute('href') ??
    element.textContent
  const text = value.trim()
  return text === '' ? null : text
}

// --- Meta tags (Open Graph, Twitter, product:) ---

function readMetaProduct(document: Document): PageProduct {
  const meta = (key: string): string | null => {
    const element = document.querySelector(`meta[property="${key}"], meta[name="${key}"]`)
    const content = element?.getAttribute('content')?.trim() ?? ''
    return content === '' ? null : content
  }
  const productPrice = meta('product:price:amount')
  const ogPrice = meta('og:price:amount')
  return {
    name: meta('og:title') ?? meta('twitter:title'),
    image: meta('og:image:secure_url') ?? meta('og:image') ?? meta('twitter:image'),
    price: productPrice ?? ogPrice,
    currency: productPrice === null ? meta('og:price:currency') : meta('product:price:currency'),
    gtin: null,
  }
}

function readText(element: Element | null): string | null {
  const text = element?.textContent.trim() ?? ''
  return text === '' ? null : text
}

function isPresent<T>(value: T | null): value is T {
  return value !== null
}
