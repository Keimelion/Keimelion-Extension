import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { storage } from 'wxt/utils/storage'
import enMessages from '../../public/_locales/en/messages.json'
import frMessages from '../../public/_locales/fr/messages.json'
import { readLocale } from '@/lib/i18n/locale'
import { serveEnglishMessages } from '@/test/test-utils'
import { chooseAccountLocale, syncAccountLocale } from './account-locale'
import { requestAccountLocale, requestSaveAccountLocale } from './account-messages'

vi.mock('./account-messages', () => ({
  requestAccountLocale: vi.fn(),
  requestSaveAccountLocale: vi.fn(),
}))

const PENDING_KEY = 'local:accountLocalePending'

describe('account locale', () => {
  beforeEach(() => {
    serveEnglishMessages()
    vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => path)
    vi.stubGlobal(
      'fetch',
      vi.fn((path: string) =>
        Promise.resolve(Response.json(path.includes('/fr/') ? frMessages : enMessages)),
      ),
    )
    vi.mocked(requestAccountLocale).mockReset().mockResolvedValue('fr')
    vi.mocked(requestSaveAccountLocale).mockReset().mockResolvedValue(true)
  })

  it("takes the account's language and keeps it for the next opening", async () => {
    await syncAccountLocale()

    expect(readLocale()).toBe('fr')
    expect(await storage.getItem('local:locale')).toBe('fr')
    expect(requestSaveAccountLocale).not.toHaveBeenCalled()
  })

  it('keeps the language shown when the account cannot be read', async () => {
    vi.mocked(requestAccountLocale).mockResolvedValue(null)

    await syncAccountLocale()

    expect(readLocale()).toBe('en')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('saves a chosen language in the account', async () => {
    await chooseAccountLocale('fr')

    expect(readLocale()).toBe('fr')
    expect(requestSaveAccountLocale).toHaveBeenCalledWith('fr')
    expect(await storage.getItem(PENDING_KEY)).toBeNull()
  })

  it('keeps a language the account did not take, and sends it again at the next opening', async () => {
    vi.mocked(requestSaveAccountLocale).mockResolvedValueOnce(false)
    vi.mocked(requestAccountLocale).mockResolvedValue('en')

    await chooseAccountLocale('fr')
    expect(readLocale()).toBe('fr')
    expect(await storage.getItem(PENDING_KEY)).toBe(true)

    await syncAccountLocale()

    expect(readLocale()).toBe('fr')
    expect(requestSaveAccountLocale).toHaveBeenLastCalledWith('fr')
    expect(requestAccountLocale).not.toHaveBeenCalled()
    expect(await storage.getItem(PENDING_KEY)).toBeNull()
  })

  it("prefers a language chosen while the account's was read", async () => {
    let answer: (locale: 'fr') => void = () => undefined
    vi.mocked(requestAccountLocale).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )

    const sync = syncAccountLocale()
    await chooseAccountLocale('en')
    answer('fr')
    await sync

    expect(readLocale()).toBe('en')
  })
})
