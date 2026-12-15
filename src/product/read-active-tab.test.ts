import { describe, expect, it, vi } from 'vitest'
import type { MockInstance } from 'vitest'
import { browser } from 'wxt/browser'
import type { Browser } from 'wxt/browser'
import { readActiveTabProduct } from './read-active-tab'
import type { ProductDraft } from './product-draft'

const DRAFT: ProductDraft = {
  name: 'Arc table lamp',
  imageUrl: 'https://shop.example.com/arc.jpg',
  price: '89.00',
  currency: 'EUR',
  gtin: null,
  sourceUrl: 'https://shop.example.com/p/1',
}

type Injection = Browser.scripting.InjectionResult

const TAB_ID = 7

// fake-browser cannot create an active tab: tabs.query answers the tab the popup was opened on.
function mockActiveTab(url: string | undefined): void {
  const tab = { id: TAB_ID, index: 0, active: true, ...(url === undefined ? {} : { url }) }
  const query = vi.spyOn(browser.tabs, 'query') as unknown as MockInstance<
    () => Promise<Partial<Browser.tabs.Tab>[]>
  >
  query.mockResolvedValue([tab])
}

function mockInjection(result: unknown): ReturnType<typeof vi.fn> {
  const executeScript = vi.fn().mockResolvedValue([{ frameId: 0, result } as Injection])
  vi.spyOn(browser.scripting, 'executeScript').mockImplementation(executeScript)
  return executeScript
}

describe('readActiveTabProduct', () => {
  it('injects the reader into the active tab and returns its draft', async () => {
    mockActiveTab('https://shop.example.com/p/1')
    const executeScript = mockInjection(DRAFT)

    expect(await readActiveTabProduct()).toEqual(DRAFT)
    expect(executeScript).toHaveBeenCalledWith({
      target: { tabId: TAB_ID },
      files: ['/content-scripts/product-reader.js'],
    })
  })

  it.each([
    ['a browser page', 'chrome://extensions/'],
    ['a local file', 'file:///Users/jane/notes.html'],
    ['a tab without a URL', undefined],
  ])('does not inject into %s', async (_case, url) => {
    mockActiveTab(url)
    const executeScript = mockInjection(DRAFT)

    expect(await readActiveTabProduct()).toBeNull()
    expect(executeScript).not.toHaveBeenCalled()
  })

  it('resolves null without an active tab', async () => {
    const query = vi.spyOn(browser.tabs, 'query') as unknown as MockInstance<() => Promise<[]>>
    query.mockResolvedValue([])

    expect(await readActiveTabProduct()).toBeNull()
  })

  it('resolves null when the page refuses the script', async () => {
    mockActiveTab('https://chromewebstore.google.com/detail/x')
    vi.spyOn(browser.scripting, 'executeScript').mockRejectedValue(
      new Error('The extensions gallery cannot be scripted.'),
    )

    expect(await readActiveTabProduct()).toBeNull()
  })

  it('resolves null when the injection returns something else than a draft', async () => {
    mockActiveTab('https://shop.example.com/p/1')
    mockInjection({ ...DRAFT, price: 'free' })

    expect(await readActiveTabProduct()).toBeNull()
  })
})
