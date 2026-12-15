import { describe, expect, it } from 'vitest'
import { listDomainCandidates } from './site-domain'

describe('listDomainCandidates', () => {
  it.each([
    ['https://www.fnac.com/a1/p', ['www.fnac.com', 'fnac.com']],
    ['https://WWW.Amazon.co.uk./dp/B0', ['www.amazon.co.uk', 'amazon.co.uk', 'co.uk']],
    ['https://cdiscount.com/', ['cdiscount.com']],
    ['http://localhost:3000/', []],
    ['http://192.168.1.10/p', []],
    ['http://[::1]/p', []],
    ['not a url', []],
  ])('lists %s as %j', (pageUrl, domains) => {
    expect(listDomainCandidates(pageUrl)).toEqual(domains)
  })
})
