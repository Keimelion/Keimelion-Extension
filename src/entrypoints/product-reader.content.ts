import { defineContentScript } from 'wxt/utils/define-content-script'
import { readProduct } from '@/product/read-product'
import type { ProductDraft } from '@/product/product-draft'

// Not in the manifest: the popup injects it into the active tab (activeTab + scripting) when it
// opens, and gets the draft back as the injection's result. It reads the page and changes nothing.
export default defineContentScript({
  registration: 'runtime',
  matches: [],
  main: (): ProductDraft => readProduct(document, location.href),
})
