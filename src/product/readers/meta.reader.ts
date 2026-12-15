import type { ProductReader } from './reader.types'
import { readMeta } from './reader.helpers'

// Open Graph, Twitter card and product: meta tags. The currency is the one of the price read.
export const metaReader: ProductReader = {
  name: 'meta',
  read: (document) => {
    const productPrice = readMeta(document, 'product:price:amount')
    return {
      name: readMeta(document, 'og:title') ?? readMeta(document, 'twitter:title'),
      image:
        readMeta(document, 'og:image:secure_url') ??
        readMeta(document, 'og:image') ??
        readMeta(document, 'twitter:image'),
      price: productPrice ?? readMeta(document, 'og:price:amount'),
      currency: readMeta(
        document,
        productPrice === null ? 'og:price:currency' : 'product:price:currency',
      ),
      gtin: null,
    }
  },
}
