const MIN_DOMAIN_LABEL_COUNT = 2
const TRAILING_DOT_REGEX = /\.$/
const IPV4_REGEX = /^\d{1,3}(?:\.\d{1,3}){3}$/

// The page's domain, then each parent domain down to two labels:
// https://www.fnac.com/a1 -> ['www.fnac.com', 'fnac.com']. None for an IP address or a bad URL.
// Same rule as the API's extractDomainCandidates, so a shop is recognised the same way on both sides.
export function listDomainCandidates(pageUrl: string): string[] {
  if (!URL.canParse(pageUrl)) return []
  const hostname = new URL(pageUrl).hostname.toLowerCase().replace(TRAILING_DOT_REGEX, '')
  if (hostname.startsWith('[') || IPV4_REGEX.test(hostname)) return []
  const labels = hostname.split('.')
  const candidateCount = Math.max(labels.length - MIN_DOMAIN_LABEL_COUNT + 1, 0)
  return Array.from({ length: candidateCount }, (_, start) => labels.slice(start).join('.'))
}
