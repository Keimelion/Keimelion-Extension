import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { storage } from 'wxt/utils/storage'
import frMessages from '../../../public/_locales/fr/messages.json'
import { requestSaveAccountLocale } from '@/account/account-messages'
import { restoreThemeSetting } from '@/lib/theme/theme'
import { AVATAR_URLS, SESSION_USER } from '@/test/api-mock'
import { renderWithIntl, stubImageLoading } from '@/test/test-utils'
import { AccountMenu } from './account-menu'

vi.mock('@/account/account-messages', () => ({
  requestAccount: vi.fn(),
  requestSaveAccountLocale: vi.fn(),
}))

const onLogout = vi.fn<() => Promise<void>>()

async function openMenu(username: string | null = 'jane'): Promise<void> {
  renderWithIntl(<AccountMenu user={{ ...SESSION_USER, username }} onLogout={onLogout} />)
  await userEvent.click(screen.getByRole('button', { name: /^Account of/ }))
}

describe('AccountMenu', () => {
  beforeEach(async () => {
    onLogout.mockReset().mockResolvedValue(undefined)
    vi.mocked(requestSaveAccountLocale).mockReset().mockResolvedValue(true)
    vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => path)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(frMessages))),
    )
    await restoreThemeSetting()
  })

  it('shows who is signed in and links to the web app in a new tab', async () => {
    await openMenu()

    const menu = screen.getByRole('menu')
    expect(within(menu).getByText('jane')).toBeInTheDocument()
    expect(within(menu).getByText(SESSION_USER.email)).toBeInTheDocument()
    const link = within(menu).getByRole('menuitem', { name: /Open Keimêlion/ })
    expect(link).toHaveAttribute('href', 'https://app.test/lists')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('shows the profile picture instead of the initial', () => {
    stubImageLoading()
    const user = { ...SESSION_USER, avatar: { urls: AVATAR_URLS } }
    renderWithIntl(<AccountMenu user={user} onLogout={onLogout} />)

    const button = screen.getByRole('button', { name: /^Account of/ })
    expect(within(button).getByRole('presentation')).toHaveAttribute('src', AVATAR_URLS.sm)
    expect(within(button).queryByText('J')).not.toBeInTheDocument()
  })

  it('shows the initial without a picture, or until it loads', () => {
    const user = { ...SESSION_USER, avatar: { urls: AVATAR_URLS } }
    renderWithIntl(<AccountMenu user={user} onLogout={onLogout} />)
    expect(screen.getByText('J')).toBeInTheDocument()
  })

  it('shows the email once for an account without a username', async () => {
    await openMenu(null)

    expect(within(screen.getByRole('menu')).getAllByText(SESSION_USER.email)).toHaveLength(1)
  })

  it('closes on Escape and gives the focus back to its button', async () => {
    await openMenu()

    await userEvent.keyboard('{Escape}')

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /^Account of/ })).toHaveFocus()
  })

  it('keeps the theme chosen with the keyboard', async () => {
    await openMenu()

    await userEvent.keyboard('t{Enter}{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: 'Light' })).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked()
    expect(screen.getByRole('menuitem', { name: 'Theme Dark' })).toBeInTheDocument()
    await waitFor(async () => {
      expect(await storage.getItem('local:theme')).toBe('dark')
    })
  })

  it('stays open on a click during the theme fade, and closes on one outside after it', async () => {
    await openMenu()
    const querySelector = vi.spyOn(document, 'querySelector')
    querySelector.mockReturnValue(document.documentElement)

    fireEvent.pointerDown(document.documentElement)
    expect(screen.getByRole('menu')).toBeInTheDocument()

    querySelector.mockReturnValue(null)
    fireEvent.pointerDown(document.documentElement)
    await waitFor(() => {
      expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    })
    querySelector.mockRestore()
  })

  it('switches the texts to the chosen language at once, keeps it and saves it in the account', async () => {
    await openMenu()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Language English' }))
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'Français' }))

    expect(await screen.findByRole('menuitem', { name: 'Se déconnecter' })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Français' })).toBeChecked()
    expect(fetch).toHaveBeenCalledWith('/_locales/fr/messages.json')
    await waitFor(async () => {
      expect(await storage.getItem('local:locale')).toBe('fr')
    })
    expect(requestSaveAccountLocale).toHaveBeenCalledWith('fr')
  })

  it('logs out', async () => {
    await openMenu()

    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }))

    expect(onLogout).toHaveBeenCalledOnce()
  })
})
