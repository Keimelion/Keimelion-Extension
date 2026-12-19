import { readText } from '../reader.helpers'
import type { PageProduct, SiteProductReader } from '../reader.types'

// The storefronts of the API's Amazon scraper. Short links (amzn.eu, a.co) redirect to them.
const AMAZON_DOMAINS = [
  'amazon.fr',
  'amazon.com',
  'amazon.co.uk',
  'amazon.de',
  'amazon.es',
  'amazon.it',
  'amazon.nl',
  'amazon.com.be',
  'amazon.pl',
  'amazon.se',
  'amazon.ca',
]

// The main image, its full-size URL in data-old-hires.
const IMAGE_SELECTOR = '#landingImage'
// A hidden input repeats this id on some pages.
const NAME_SELECTOR = 'span#productTitle'

interface PriceInputs {
  amount: string
  currency: string
}

// The hidden inputs of the purchase form: the price shown, free of any locale format. The second
// pair is the one of Kindle books.
const PRICE_INPUTS: readonly PriceInputs[] = [
  {
    amount: 'input[name$="[customerVisiblePrice][amount]"]',
    currency: 'input[name$="[customerVisiblePrice][currencyCode]"]',
  },
  {
    amount: 'input[name="displayedPrice"]',
    currency: 'input[name="displayedPriceCurrencyCode"]',
  },
]

const PRICE_DECIMALS = 2

// Amazon product pages carry no JSON-LD, microdata nor Open Graph, and their first heading is often
// not the product's.
export const amazonReader: SiteProductReader = {
  name: 'amazon',
  domains: AMAZON_DOMAINS,
  read: (document) => {
    const image = document.querySelector(IMAGE_SELECTOR)
    return {
      name: readText(document.querySelector(NAME_SELECTOR)),
      image: readAttribute(image, 'data-old-hires') ?? readAttribute(image, 'src'),
      ...readOffer(document),
      gtin: null,
    }
  },
}

function readOffer(document: Document): Pick<PageProduct, 'price' | 'currency'> {
  for (const inputs of PRICE_INPUTS) {
    const amount = document.querySelector(inputs.amount)
    const price = roundPrice(readAttribute(amount, 'value'))
    const currency = readAttribute(
      amount?.closest('form')?.querySelector(inputs.currency) ?? null,
      'value',
    )
    if (price !== null && currency !== null) return { price, currency }
  }
  return { price: null, currency: null }
}

// A price converted to the visitor's currency comes unrounded (6.09789552015942200 for 6.10).
function roundPrice(amount: string | null): string | null {
  if (amount === null) return null
  const value = Number(amount)
  return Number.isFinite(value) ? value.toFixed(PRICE_DECIMALS) : null
}

function readAttribute(element: Element | null, attribute: string): string | null {
  const value = element?.getAttribute(attribute)?.trim() ?? ''
  return value === '' ? null : value
}
