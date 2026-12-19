import { EMPTY_PAGE_PRODUCT } from './reader.types'
import type { ProductReader } from './reader.types'
import { GTIN_PROPERTIES, isPresent } from './reader.helpers'

const MICRODATA_PRODUCT_SELECTOR = '[itemscope][itemtype*="schema.org/Product"]'
const MICRODATA_OFFER_SELECTOR = '[itemprop~="offers"]'

// schema.org Product in microdata (itemscope / itemprop attributes).
export const microdataReader: ProductReader = {
  name: 'microdata',
  read: (document) => {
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
  },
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
