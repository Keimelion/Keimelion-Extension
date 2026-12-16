import { headingReader } from './heading.reader'
import { jsonLdReader } from './json-ld.reader'
import { metaReader } from './meta.reader'
import { microdataReader } from './microdata.reader'
import { amazonReader } from './sites/amazon.reader'
import { listDomainCandidates } from './site-domain'
import type { ProductReader, SiteProductReader } from './reader.types'

// Shop readers, one file each under sites/, for the shops the generic readers read badly. Two readers
// must not claim the same domain.
export const SITE_READERS: readonly SiteProductReader[] = [amazonReader]

// Every page, most reliable first. A field is taken from the first reader that gives a valid value.
export const GENERIC_READERS: readonly ProductReader[] = [
  jsonLdReader,
  microdataReader,
  metaReader,
  headingReader,
]

// The readers to run on a page, in order: its shop reader when there is one, then the generic ones.
export function selectReaders(
  pageUrl: string,
  siteReaders: readonly SiteProductReader[] = SITE_READERS,
): ProductReader[] {
  const siteReader = listDomainCandidates(pageUrl)
    .map((domain) => siteReaders.find((reader) => reader.domains.includes(domain)))
    .find((reader) => reader !== undefined)
  return siteReader === undefined ? [...GENERIC_READERS] : [siteReader, ...GENERIC_READERS]
}
