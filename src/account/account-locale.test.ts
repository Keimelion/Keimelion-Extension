import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { storage } from 'wxt/utils/storage'
import enMessages from '../../public/_locales/en/messages.json'
import frMessages from '../../public/_locales/fr/messages.json'
import { readLocale } from '@/lib/i18n/locale'
import { AVATAR_URLS, SESSION_USER } from '@/test/api-mock'
import { serveEnglishMessages } from '@/test/test-utils'
import { chooseAccountLocale, syncAccount } from './account-locale'
import { requestAccount, requestSaveAccountLocale } from './account-messages'
import type { Account } from './account-messages'

vi.mock('./account-messages', () => ({
  requestAccount: vi.fn(),
  requestSaveAccountLocale: vi.fn(),
}))

const ACCOUNT_USER = { ...SESSION_USER, avatar: { urls: AVATAR_URLS } }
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
    vi.mocked(requestAccount).mockReset().mockResolvedValue({ locale: 'fr', user: ACCOUNT_USER })
    vi.mocked(requestSaveAccountLocale).mockReset().mockResolvedValue(true)
  })

  it("takes the account's language and keeps it for the next opening", async () => {
    expect(await syncAccount()).toEqual(ACCOUNT_USER)

    expect(readLocale()).toBe('fr')
    expect(await storage.getItem('local:locale')).toBe('fr')
    expect(requestSaveAccountLocale).not.toHaveBeenCalled()
  })

  it('keeps the language shown when the account cannot be read', async () => {
    vi.mocked(requestAccount).mockResolvedValue(null)

    expect(await syncAccount()).toBeNull()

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
    vi.mocked(requestAccount).mockResolvedValue({ locale: 'en', user: ACCOUNT_USER })

    await chooseAccountLocale('fr')
    expect(readLocale()).toBe('fr')
    expect(await storage.getItem(PENDING_KEY)).toBe(true)

    expect(await syncAccount()).toEqual(ACCOUNT_USER)

    expect(readLocale()).toBe('fr')
    expect(requestSaveAccountLocale).toHaveBeenLastCalledWith('fr')
    expect(await storage.getItem(PENDING_KEY)).toBeNull()
  })

  it("prefers a language chosen while the account's was read", async () => {
    let answer: (account: Account) => void = () => undefined
    vi.mocked(requestAccount).mockReturnValue(
      new Promise((resolve) => {
        answer = resolve
      }),
    )

    const sync = syncAccount()
    await chooseAccountLocale('en')
    answer({ locale: 'fr', user: ACCOUNT_USER })
    await sync

    expect(readLocale()).toBe('en')
  })
})
