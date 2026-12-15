import { describe, expect, it, vi } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import enMessages from '../../../public/_locales/en/messages.json'
import frMessages from '../../../public/_locales/fr/messages.json'
import { formatMessage, toMessageKey, translate } from './messages'

type LocaleMessages = Readonly<Record<string, { message: string }>>

function placeholdersOf(messages: LocaleMessages): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(messages).map(([key, { message }]) => [
      key,
      [...message.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? '').sort(),
    ]),
  )
}

describe('messages', () => {
  it('has the same keys and placeholders in French and English', () => {
    expect(placeholdersOf(frMessages)).toEqual(placeholdersOf(enMessages))
  })

  it('stores a web-style id under a browser.i18n key', () => {
    expect(toMessageKey('common.password_input.show')).toBe('common__password_input__show')
  })

  it('fills named placeholders and leaves unknown ones', () => {
    expect(formatMessage('Signed in as {name}, {missing}', { name: 'Jane' })).toBe(
      'Signed in as Jane, {missing}',
    )
    expect(formatMessage('No values', undefined)).toBe('No values')
  })

  it('translates through browser.i18n', () => {
    vi.spyOn(fakeBrowser.i18n, 'getMessage').mockReturnValue('Connecté en tant que {name}')

    expect(translate('popup.signed_in_as', { name: 'Jane' })).toBe('Connecté en tant que Jane')
    expect(fakeBrowser.i18n.getMessage).toHaveBeenCalledWith('popup__signed_in_as')
  })
})
