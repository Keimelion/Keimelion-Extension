export const GTIN_PROPERTIES = ['gtin', 'gtin13', 'gtin14', 'gtin12', 'gtin8'] as const

// The trimmed text of an element, null when it is missing or blank.
export function readText(element: Element | null): string | null {
  const text = element?.textContent.trim() ?? ''
  return text === '' ? null : text
}

// The trimmed content of a <meta property="key"> or <meta name="key">, null when missing or blank.
export function readMeta(document: Document, key: string): string | null {
  const element = document.querySelector(`meta[property="${key}"], meta[name="${key}"]`)
  const content = element?.getAttribute('content')?.trim() ?? ''
  return content === '' ? null : content
}

export function isPresent<T>(value: T | null): value is T {
  return value !== null
}
