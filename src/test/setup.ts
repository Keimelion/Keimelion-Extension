import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { chosenMessages } from '@/lib/i18n/messages'

beforeEach(() => {
  fakeBrowser.reset()
  chosenMessages.set(null)
  // fake-browser does not implement i18n: tests assert on message keys
  vi.spyOn(fakeBrowser.i18n, 'getMessage').mockImplementation((key) => key)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
