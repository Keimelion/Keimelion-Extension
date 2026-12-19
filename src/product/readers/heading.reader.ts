import { EMPTY_PAGE_PRODUCT } from './reader.types'
import type { ProductReader } from './reader.types'
import { readText } from './reader.helpers'

// Last resort, for the name only: the page's first heading, else its title.
export const headingReader: ProductReader = {
  name: 'heading',
  read: (document) => ({
    ...EMPTY_PAGE_PRODUCT,
    name: readText(document.querySelector('h1')) ?? readText(document.querySelector('title')),
  }),
}
