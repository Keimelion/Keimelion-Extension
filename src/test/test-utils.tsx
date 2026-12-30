import { render } from '@testing-library/react'
import type { RenderOptions, RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import enMessages from '../../public/_locales/en/messages.json'

interface LocaleMessage {
  message: string
}

const EN_MESSAGES: Readonly<Record<string, LocaleMessage | undefined>> = enMessages

// The setup file makes browser.i18n return message keys. Components copied from Keimelion-Web
// come with tests asserting English text: serve the English messages, as its IntlProvider does.
export function serveEnglishMessages(): void {
  vi.spyOn(fakeBrowser.i18n, 'getMessage').mockImplementation((key) => {
    const entry = EN_MESSAGES[key]
    if (entry === undefined) throw new Error(`Missing English message: ${key}`)
    return entry.message
  })
}

// Same name as Keimelion-Web's helper, so copied tests run unchanged.
export function renderWithIntl(
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
): RenderResult {
  serveEnglishMessages()
  return render(ui, options)
}

// jsdom loads no image: the avatar shows its picture only once loaded.
export function stubImageLoading(): void {
  class LoadedImage extends EventTarget {
    complete = true
    naturalWidth = 1
    src = ''
  }
  vi.stubGlobal('Image', LoadedImage)
}
