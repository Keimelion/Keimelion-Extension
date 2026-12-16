import { describe, expect, it } from 'vitest'
import convertedPriceHtml from '@/product/fixtures/amazon-converted-price.html?raw'
import kindleHtml from '@/product/fixtures/amazon-kindle.html?raw'
import productHtml from '@/product/fixtures/amazon-product.html?raw'
import type { ProductDraft } from '@/product/product-draft'
import { readProduct } from '@/product/read-product'

const PAGE_URL = 'https://www.amazon.fr/dp/B0D1DLY4H4?th=1'

function readHtml(html: string, pageUrl: string = PAGE_URL): ProductDraft {
  return readProduct(new DOMParser().parseFromString(html, 'text/html'), pageUrl)
}

describe('amazonReader', () => {
  it('reads a product page, not the heading of another block', () => {
    expect(readHtml(productHtml)).toEqual({
      name: 'SKYLEO Lampe de Bureau LED- Lampe Architecte 1300LM - 5 Modes de Couleur X 11 Niveaux de Luminosité - Bras Pivotant Réglable - Fonction Minuterie et Mémoire - 12W Desk Lamp - Noir',
      imageUrl: 'https://m.media-amazon.com/images/I/81BmsA+gTML._AC_SL1500_.jpg',
      price: '29.99',
      currency: 'EUR',
      gtin: null,
      sourceUrl: PAGE_URL,
    })
  })

  it('rounds a converted price to the one shown', () => {
    expect(readHtml(convertedPriceHtml, 'https://www.amazon.co.uk/dp/0747532699')).toMatchObject({
      name: "Harry Potter and the Philosopher's Stone (Book 1)",
      price: '6.10',
      currency: 'EUR',
    })
  })

  it('reads the price of a Kindle book', () => {
    expect(readHtml(kindleHtml)).toMatchObject({
      name: 'Le jour où Rose a disparu: Lauréat du Prix Babelio 2026 catégorie Littérature française',
      price: '3.49',
      currency: 'EUR',
    })
  })

  it('reads the name and image of a product without an offer, and the small image if need be', () => {
    const html = `<h1>Follow the author</h1><span id="productTitle">A lamp</span>
      <img id="landingImage" data-old-hires="" src="https://m.media-amazon.com/images/I/a.jpg">`

    expect(readHtml(html)).toMatchObject({
      name: 'A lamp',
      imageUrl: 'https://m.media-amazon.com/images/I/a.jpg',
      price: null,
      currency: null,
    })
  })

  it('never takes the currency of another form', () => {
    const html = `<form><input name="displayedPrice" value="12"></form>
      <form><input name="displayedPriceCurrencyCode" value="EUR"></form>`

    expect(readHtml(html)).toMatchObject({ price: null, currency: null })
  })
})
