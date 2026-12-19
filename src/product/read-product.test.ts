import { describe, expect, it } from 'vitest'
import emptyHtml from './fixtures/empty.html?raw'
import cdiscountProductHtml from './fixtures/cdiscount-product.html?raw'
import fnacProductHtml from './fixtures/fnac-product.html?raw'
import hostileHtml from './fixtures/hostile.html?raw'
import jsonLdOnlyHtml from './fixtures/json-ld-only.html?raw'
import microdataOnlyHtml from './fixtures/microdata-only.html?raw'
import openGraphOnlyHtml from './fixtures/open-graph-only.html?raw'
import shopLikeHtml from './fixtures/shop-like.html?raw'
import { readProduct } from './read-product'
import { EMPTY_PAGE_PRODUCT } from './readers/reader.types'
import type { SiteProductReader } from './readers/reader.types'
import type { ProductDraft } from './product-draft'

const PAGE_URL = 'https://shop.example.com/p/1'

function readHtml(
  html: string,
  pageUrl: string = PAGE_URL,
  siteReaders: SiteProductReader[] = [],
): ProductDraft {
  return readProduct(new DOMParser().parseFromString(html, 'text/html'), pageUrl, siteReaders)
}

describe('readProduct', () => {
  it('reads a JSON-LD Product found in an @graph', () => {
    expect(readHtml(jsonLdOnlyHtml)).toEqual({
      name: 'Arc table lamp, brass',
      imageUrl: 'https://shop.example.com/media/arc-lamp.jpg',
      price: '1299.99',
      currency: 'EUR',
      gtin: '04006381333931',
      sourceUrl: PAGE_URL,
    })
  })

  it('reads a recorded Fnac page from its JSON-LD: the shop needs no reader of its own', () => {
    const pageUrl = 'https://www.fnac.com/a20632659/Astro-Bot-PS5-Jeu-video-Playstation-5'

    expect(readHtml(fnacProductHtml, pageUrl)).toEqual({
      name: 'Astro Bot PS5',
      imageUrl:
        'https://static.fnac-static.com/multimedia/Images/58/B5/C0/16/23858008-1505-3756-1/tsp20251005114617/Astro-Bot-PS5.jpg',
      price: '49.99',
      currency: 'EUR',
      gtin: '00711719591818',
      sourceUrl: pageUrl,
    })
  })

  it('reads a Cdiscount page, whose JSON-LD type is in lowercase', () => {
    const pageUrl =
      'https://www.cdiscount.com/high-tech/casques-baladeur-hifi/casque-tv-cgv-prelude-3-duo-bluetooth-5-3/f-1065420-cgv1701769717882.html'

    expect(readHtml(cdiscountProductHtml, pageUrl)).toEqual({
      name: 'Casque TV - CGV - Prelude 3 Duo - Bluetooth 5.3 - Circum-aural - Filaire - Noir',
      imageUrl:
        'https://www.cdiscount.com/pdt2/8/8/2/1/700x700/cgv1701769717882/rw/casque-tv-cgv-prelude-3-duo-bluetooth-5-3.jpg',
      price: '99',
      currency: 'EUR',
      gtin: '03322102084502',
      sourceUrl: pageUrl,
    })
  })

  it('reads schema.org microdata', () => {
    expect(readHtml(microdataOnlyHtml)).toEqual({
      name: 'Casque sans fil Aria',
      imageUrl: 'https://cdn.example.com/aria.png',
      price: '149.90',
      currency: 'EUR',
      gtin: '00000096385074',
      sourceUrl: PAGE_URL,
    })
  })

  it('reads Open Graph and product meta tags', () => {
    expect(readHtml(openGraphOnlyHtml)).toEqual({
      name: 'Linen throw, sage',
      imageUrl: 'https://shop.example.com/img/throw.jpg',
      price: '1299.00',
      currency: 'GBP',
      gtin: null,
      sourceUrl: PAGE_URL,
    })
  })

  it('prefers JSON-LD, and takes price and currency from the same source', () => {
    // The JSON-LD offer has an unsupported currency: the microdata offer is used whole, never the
    // JSON-LD price with another source's currency.
    expect(readHtml(shopLikeHtml)).toEqual({
      name: 'Robot pâtissier Kora 1000 W',
      imageUrl: 'https://cdn.shop.example/kora-front.jpg',
      price: '1349.00',
      currency: 'EUR',
      gtin: null,
      sourceUrl: PAGE_URL,
    })
  })

  it('drops every value the API would refuse and falls back to the heading', () => {
    expect(readHtml(hostileHtml)).toEqual({
      name: 'Only the heading',
      imageUrl: null,
      price: null,
      currency: null,
      gtin: null,
      sourceUrl: PAGE_URL,
    })
  })

  it('keeps only the page URL when the page says nothing', () => {
    expect(readHtml(emptyHtml)).toEqual({
      name: null,
      imageUrl: null,
      price: null,
      currency: null,
      gtin: null,
      sourceUrl: PAGE_URL,
    })
  })

  it('leaves out the URL of a page that is not https', () => {
    expect(readHtml(emptyHtml, 'http://shop.example.com/p/1').sourceUrl).toBeNull()
  })

  it('falls back to the document title when there is no heading', () => {
    expect(readHtml('<title> Gift  card </title><body></body>').name).toBe('Gift card')
  })

  it('cuts a long name to the API maximum without splitting a character', () => {
    const document = new DOMParser().parseFromString(`<h1>${'🎧'.repeat(310)}</h1>`, 'text/html')

    expect(readProduct(document, PAGE_URL).name).toBe('🎧'.repeat(300))
  })

  describe('with a shop reader', () => {
    const SHOP_URL = 'https://www.shop.example.com/p/1'

    function shopReader(read: SiteProductReader['read']): SiteProductReader {
      return { name: 'shop', domains: ['shop.example.com'], read }
    }

    it('takes what the shop reader finds and fills the rest from the generic readers', () => {
      const reader = shopReader(() => ({ ...EMPTY_PAGE_PRODUCT, name: 'Arc lamp (shop reader)' }))

      expect(readHtml(jsonLdOnlyHtml, SHOP_URL, [reader])).toEqual({
        name: 'Arc lamp (shop reader)',
        imageUrl: 'https://www.shop.example.com/media/arc-lamp.jpg',
        price: '1299.99',
        currency: 'EUR',
        gtin: '04006381333931',
        sourceUrl: SHOP_URL,
      })
    })

    it('gives the shop reader the document and the page URL', () => {
      const reader = shopReader((document, pageUrl) => ({
        ...EMPTY_PAGE_PRODUCT,
        name: `${document.querySelector('h1')?.textContent ?? ''} @ ${new URL(pageUrl).pathname}`,
      }))

      expect(readHtml(jsonLdOnlyHtml, SHOP_URL, [reader]).name).toBe('Arc table lamp @ /p/1')
    })

    it('skips a shop reader that throws', () => {
      const reader = shopReader(() => {
        throw new TypeError('The shop changed its page')
      })

      expect(readHtml(jsonLdOnlyHtml, SHOP_URL, [reader]).name).toBe('Arc table lamp, brass')
    })

    it('ignores the shop reader on another site', () => {
      const reader = shopReader(() => ({ ...EMPTY_PAGE_PRODUCT, name: 'Wrong shop' }))

      expect(readHtml(jsonLdOnlyHtml, 'https://other-shop.example.com/p/1', [reader]).name).toBe(
        'Arc table lamp, brass',
      )
    })
  })
})
