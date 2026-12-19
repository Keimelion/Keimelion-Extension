// What one reader found on the page, unchecked: readProduct validates every field with the SDK.
export interface PageProduct {
  name: string | null
  image: string | null
  price: string | null
  currency: string | null
  gtin: string | null
}

export const EMPTY_PAGE_PRODUCT: PageProduct = {
  name: null,
  image: null,
  price: null,
  currency: null,
  gtin: null,
}

// One way to read a product from a rendered page. Synchronous and pure: it only reads `document`
// (no DOM change, no network, no console), the page being already loaded in the user's browser.
export interface ProductReader {
  name: string
  read: (document: Document, pageUrl: string) => PageProduct
}

// A reader for one shop, chosen by the page's domain or a parent domain (fnac.com covers
// www.fnac.com). It runs before the generic readers, which fill the fields it leaves null.
export interface SiteProductReader extends ProductReader {
  domains: readonly string[]
}
