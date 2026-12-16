import { describe, expect, it } from 'vitest'
import type { ProductDraft } from '@/product/product-draft'
import { NO_GIFT_ERRORS, buildGiftRequest, isCompleteProduct, toGiftValues } from './gift-values'

const DRAFT: ProductDraft = {
  name: 'Arc table lamp',
  imageUrl: 'https://shop.example.com/arc.jpg',
  price: '89.00',
  currency: 'CHF',
  gtin: '04006381333931',
  sourceUrl: 'https://shop.example.com/p/1',
}

describe('buildGiftRequest', () => {
  it('sends what was read on the page, untouched', () => {
    expect(buildGiftRequest(toGiftValues(DRAFT))).toEqual({
      isValid: true,
      product: { ...DRAFT, quantityDesired: 1 },
    })
  })

  it('leaves out what is empty: the name is enough', () => {
    const result = buildGiftRequest({ ...toGiftValues(null), name: ' A lamp ', note: '  ' })

    expect(result).toEqual({
      isValid: true,
      product: { name: 'A lamp', currency: 'EUR', quantityDesired: 1 },
    })
  })

  it.each([
    ['89,00', '89.00'],
    ['1 299,9', '1299.9'],
  ])('reads a price typed as %s', (typed, price) => {
    expect(buildGiftRequest({ ...toGiftValues(DRAFT), price: typed })).toMatchObject({
      product: { price },
    })
  })

  it('points at every invalid field', () => {
    const values = { ...toGiftValues(null), name: ' ', price: 'free', sourceUrl: 'http://shop.fr' }

    expect(buildGiftRequest(values)).toEqual({
      isValid: false,
      errors: {
        ...NO_GIFT_ERRORS,
        name: 'gift.name_invalid',
        price: 'gift.price_invalid',
        sourceUrl: 'gift.link_invalid',
      },
    })
  })
})

describe('isCompleteProduct', () => {
  it.each([
    ['a name and a price', { ...DRAFT, gtin: null }, true],
    ['a name and a product code', { ...DRAFT, price: null, currency: null }, true],
    ['only a title and a picture', { ...DRAFT, price: null, currency: null, gtin: null }, false],
    ['no name', { ...DRAFT, name: null }, false],
  ])('with %s: %#', (_case, draft, isComplete) => {
    expect(isCompleteProduct(draft)).toBe(isComplete)
  })
})
