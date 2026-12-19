import { describe, expect, it } from 'vitest'
import { EMPTY_PAGE_PRODUCT } from './reader.types'
import { GENERIC_READERS, SITE_READERS, selectReaders } from './readers.registry'
import type { SiteProductReader } from './reader.types'

const SHOP_READER: SiteProductReader = {
  name: 'shop',
  domains: ['shop.example', 'shop.example.fr'],
  read: () => EMPTY_PAGE_PRODUCT,
}

describe('readers registry', () => {
  it('gives each shop domain to one reader only', () => {
    const domains = SITE_READERS.flatMap((reader) => reader.domains)

    expect(new Set(domains).size).toBe(domains.length)
  })

  it('runs the shop reader first, matched on a parent domain', () => {
    expect(selectReaders('https://www.shop.example/p/1', [SHOP_READER])).toEqual([
      SHOP_READER,
      ...GENERIC_READERS,
    ])
  })

  it('runs only the generic readers on another site', () => {
    expect(selectReaders('https://shop.example.com/p/1', [SHOP_READER])).toEqual(GENERIC_READERS)
  })
})
