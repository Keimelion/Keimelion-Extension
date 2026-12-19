import { EMPTY_PAGE_PRODUCT } from './reader.types'
import type { PageProduct, ProductReader } from './reader.types'
import { GTIN_PROPERTIES, isPresent } from './reader.helpers'

type JsonObject = Record<string, unknown>

// Compared without case: some shops write "product" (Cdiscount).
const PRODUCT_TYPE = 'product'
const JSON_LD_SELECTOR = 'script[type="application/ld+json"]'
// Bounds the walk through hostile or huge JSON-LD.
const MAX_JSON_LD_BLOCKS = 20
const MAX_JSON_LD_DEPTH = 5

// schema.org Product in a JSON-LD block: the block itself, an entry of an array or @graph, or the
// mainEntity of a page.
export const jsonLdReader: ProductReader = {
  name: 'json-ld',
  read: (document) => {
    const blocks = Array.from(document.querySelectorAll(JSON_LD_SELECTOR)).slice(
      0,
      MAX_JSON_LD_BLOCKS,
    )
    for (const block of blocks) {
      const product = findJsonLdProduct(parseJson(block.textContent), 0)
      if (product !== null) return toPageProduct(product)
    }
    return EMPTY_PAGE_PRODUCT
  },
}

function parseJson(text: string | null): unknown {
  if (text === null) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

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
  if (Array.isArray(type)) return type.some(hasProductType)
  return typeof type === 'string' && type.toLowerCase() === PRODUCT_TYPE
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
