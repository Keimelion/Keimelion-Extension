import { browser } from 'wxt/browser'
import { productDraftSchema } from './product-draft'
import type { ProductDraft } from './product-draft'

// Built by WXT from src/entrypoints/product-reader.content.ts.
const PRODUCT_READER_FILE = '/content-scripts/product-reader.js'
// Only web pages can be read: chrome://, the stores, file:// and the PDF viewer refuse scripts.
const READABLE_PROTOCOLS: readonly string[] = ['https:', 'http:']

// Reads the product of the tab the popup was opened on. Resolves null when the page cannot be read
// (browser page, store, closed tab, script refused), never rejects.
export async function readActiveTabProduct(): Promise<ProductDraft | null> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true })
  if (tab?.id === undefined || !isReadablePage(tab.url)) return null
  try {
    const [injection] = await browser.scripting.executeScript({
      target: { tabId: tab.id },
      files: [PRODUCT_READER_FILE],
    })
    const draft = productDraftSchema.safeParse(injection?.result)
    return draft.success ? draft.data : null
  } catch {
    return null
  }
}

function isReadablePage(url: string | undefined): boolean {
  if (url === undefined) return false
  try {
    return READABLE_PROTOCOLS.includes(new URL(url).protocol)
  } catch {
    return false
  }
}
