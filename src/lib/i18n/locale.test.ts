import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { storage } from 'wxt/utils/storage'
import frMessages from '../../../public/_locales/fr/messages.json'
import { serveEnglishMessages } from '@/test/test-utils'
import { readLocale, restoreLocale } from './locale'
import { translate } from './messages'

describe('locale', () => {
  beforeEach(() => {
    serveEnglishMessages()
    vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => path)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(frMessages))),
    )
  })

  it.each([null, 'de'])("follows the browser's language when %s is stored", async (stored) => {
    await storage.setItem('local:locale', stored)

    await restoreLocale()

    expect(readLocale()).toBe('en')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('restores the chosen language over the one of the browser', async () => {
    await storage.setItem('local:locale', 'fr')

    await restoreLocale()

    expect(readLocale()).toBe('fr')
    expect(translate('popup.logout')).toBe('Se déconnecter')
  })
})
