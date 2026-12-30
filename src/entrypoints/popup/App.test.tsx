import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import frMessages from '../../../public/_locales/fr/messages.json'
import { requestAccount } from '@/account/account-messages'
import {
  requestLogin,
  requestLogout,
  requestRegister,
  requestSessionState,
} from '@/auth/session-messages'
import { SessionStatuses } from '@/auth/session-state'
import type { SessionState } from '@/auth/session-state'
import { requestLists } from '@/gifts/gift-messages'
import { readActiveTabProduct } from '@/product/read-active-tab'
import { AVATAR_URLS, SESSION_USER } from '@/test/api-mock'
import { renderWithIntl, stubImageLoading } from '@/test/test-utils'
import { App } from './App'

vi.mock('@/auth/session-messages', () => ({
  requestSessionState: vi.fn(),
  requestLogin: vi.fn(),
  requestRegister: vi.fn(),
  requestLogout: vi.fn(),
}))

vi.mock('@/product/read-active-tab', () => ({ readActiveTabProduct: vi.fn() }))

vi.mock('@/gifts/gift-messages', () => ({ requestLists: vi.fn() }))

vi.mock('@/account/account-messages', () => ({
  requestAccount: vi.fn(),
  requestSaveAccountLocale: vi.fn(),
}))

const SIGNED_IN: SessionState = { status: SessionStatuses.SIGNED_IN, user: SESSION_USER }
const SIGNED_OUT: SessionState = { status: SessionStatuses.SIGNED_OUT }
const SESSION_EXPIRED: SessionState = {
  status: SessionStatuses.SESSION_EXPIRED,
  email: SESSION_USER.email,
}

async function submitCredentials(email: string, password: string): Promise<void> {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email'), email)
  if (password !== '') await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Log in' }))
}

describe('App', () => {
  beforeEach(() => {
    vi.mocked(requestSessionState).mockReset().mockResolvedValue(SIGNED_OUT)
    vi.mocked(requestLogin).mockReset()
    vi.mocked(requestRegister).mockReset()
    vi.mocked(requestLogout).mockReset()
    vi.mocked(readActiveTabProduct).mockReset().mockResolvedValue(null)
    vi.mocked(requestAccount).mockReset().mockResolvedValue(null)
    vi.mocked(requestLists)
      .mockReset()
      .mockResolvedValue({
        isSuccess: true,
        data: { lists: [], occasions: [], lastUsedListId: null },
      })
  })

  it('signs in from the form', async () => {
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
    renderWithIntl(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect(await screen.findByText('This is not a product page')).toBeInTheDocument()
    expect(requestLogin).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'secret' })
  })

  it("shows the account's language once signed in", async () => {
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    vi.mocked(requestAccount).mockResolvedValue({ locale: 'fr', user: SESSION_USER })
    vi.spyOn(fakeBrowser.runtime, 'getURL').mockImplementation((path) => path)
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve(Response.json(frMessages))),
    )
    renderWithIntl(<App />)

    expect(await screen.findByText("Ce n'est pas une page produit")).toBeInTheDocument()
  })

  it('shows a picture changed since the session was stored', async () => {
    stubImageLoading()
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    vi.mocked(requestAccount).mockResolvedValue({
      locale: 'en',
      user: { ...SESSION_USER, avatar: { urls: AVATAR_URLS } },
    })
    renderWithIntl(<App />)

    expect(await screen.findByRole('presentation')).toHaveAttribute('src', AVATAR_URLS.sm)
  })

  it('does not read the account when signed out', async () => {
    renderWithIntl(<App />)

    expect(await screen.findByLabelText('Email')).toBeInTheDocument()
    expect(requestAccount).not.toHaveBeenCalled()
  })

  it('shows field errors on the fields without calling the background', async () => {
    renderWithIntl(<App />)

    await submitCredentials('not-an-email', '')

    expect(await screen.findByLabelText('Email')).toHaveAccessibleDescription(
      'Enter a valid email address.',
    )
    expect(screen.getByLabelText('Password')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(requestLogin).not.toHaveBeenCalled()
  })

  it.each([
    [ErrorCode.UNAUTHORIZED, 'Wrong email or password.'],
    [ErrorCode.EMAIL_NOT_VERIFIED, 'Verify your email address first'],
    [ErrorCode.ACCOUNT_BANNED, 'This account has been suspended.'],
    [ErrorCode.RATE_LIMIT_EXCEEDED, 'Too many attempts.'],
    [ClientErrorCode.NETWORK_ERROR, "We can't reach Keimêlion right now."],
    [ErrorCode.INTERNAL_ERROR, 'Something went wrong on our side.'],
  ])('explains a login refused with %s and lets the user retry', async (errorCode, message) => {
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: false, errorCode, rejectedFields: [] })
    renderWithIntl(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('links to the web app to reset the password, in a new tab', async () => {
    renderWithIntl(<App />)

    const forgotPassword = await screen.findByRole('link', { name: /Forgot password\?/ })

    expect(forgotPassword).toHaveAttribute('href', 'https://app.test/auth/forgot-password')
    expect(forgotPassword).toHaveAttribute('target', '_blank')
  })

  it('returns to the login form after a logout', async () => {
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    vi.mocked(requestLogout).mockResolvedValue(SIGNED_OUT)
    renderWithIntl(<App />)

    await userEvent.click(await screen.findByRole('button', { name: /^Account of/ }))
    await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }))

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  describe('session expired', () => {
    it('asks to log in again, with the email filled in and the password focused', async () => {
      vi.mocked(requestSessionState).mockResolvedValue(SESSION_EXPIRED)
      renderWithIntl(<App />)

      expect(await screen.findByRole('heading', { name: 'Session expired' })).toBeInTheDocument()
      expect(screen.getByLabelText('Email')).toHaveValue(SESSION_USER.email)
      expect(screen.getByLabelText('Password')).toHaveFocus()
      expect(screen.queryByRole('button', { name: 'Create an account' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: /^Account of/ })).not.toBeInTheDocument()
    })

    it('logs in again', async () => {
      vi.mocked(requestSessionState).mockResolvedValue(SESSION_EXPIRED)
      vi.mocked(requestLogin).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
      renderWithIntl(<App />)

      await userEvent.type(await screen.findByLabelText('Password'), 'secret')
      await userEvent.click(screen.getByRole('button', { name: 'Log in again' }))

      expect(await screen.findByText('This is not a product page')).toBeInTheDocument()
      expect(requestLogin).toHaveBeenCalledWith({ email: SESSION_USER.email, password: 'secret' })
    })

    it('shows when the session is lost while the popup is open', async () => {
      vi.mocked(requestSessionState)
        .mockResolvedValueOnce(SIGNED_IN)
        .mockResolvedValueOnce(SESSION_EXPIRED)
      vi.mocked(requestLists).mockResolvedValue({
        isSuccess: false,
        failure: { errorCode: ErrorCode.UNAUTHORIZED, rejectedFields: [], existingItem: null },
      })
      renderWithIntl(<App />)

      expect(await screen.findByRole('heading', { name: 'Session expired' })).toBeInTheDocument()
    })
  })

  it('offers a retry when the session cannot be checked', async () => {
    vi.mocked(requestSessionState).mockRejectedValueOnce(new Error('No receiver'))
    renderWithIntl(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent("We can't reach Keimêlion")
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  describe('signup', () => {
    async function openSignup(): Promise<void> {
      renderWithIntl(<App />)
      await userEvent.click(await screen.findByRole('button', { name: 'Create an account' }))
    }

    async function submitSignup(email: string, password: string): Promise<void> {
      const user = userEvent.setup()
      await user.type(screen.getByLabelText('Username', { exact: false }), 'jane')
      await user.type(screen.getByLabelText('Email'), email)
      await user.type(screen.getByLabelText('Password'), password)
      await user.click(screen.getByRole('button', { name: 'Create my account' }))
    }

    it('creates the account in the popup and asks to check the inbox', async () => {
      vi.mocked(requestRegister).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
      await openSignup()

      await submitSignup('jane@example.com', 'a long secret')

      expect(requestRegister).toHaveBeenCalledWith({
        username: 'jane',
        email: 'jane@example.com',
        password: 'a long secret',
        isMarketingOptedIn: false,
      })
      expect(
        await screen.findByRole('complementary', { name: 'Check your inbox' }),
      ).toHaveTextContent('We sent a confirmation link to jane@example.com.')
    })

    it('sends no username when the field is left empty', async () => {
      vi.mocked(requestRegister).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
      await openSignup()
      const user = userEvent.setup()

      await user.type(screen.getByLabelText('Email'), 'jane@example.com')
      await user.type(screen.getByLabelText('Password'), 'a long secret')
      await user.click(screen.getByRole('button', { name: 'Create my account' }))

      expect(requestRegister).toHaveBeenCalledWith(expect.objectContaining({ username: null }))
    })

    it('checks the fields with the API rules before sending', async () => {
      await openSignup()

      await submitSignup('not-an-email', 'short')

      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        'Enter a valid email address.',
      )
      expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
        'At least 8 characters. Add a few more.',
      )
      expect(requestRegister).not.toHaveBeenCalled()
    })

    it('offers to log in with the email when it is already taken', async () => {
      vi.mocked(requestRegister).mockResolvedValue({
        isSuccess: false,
        errorCode: ErrorCode.CONFLICT,
        rejectedFields: [],
      })
      await openSignup()

      await submitSignup('jane@example.com', 'a long secret')
      expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(
        /An account already exists with this email\./,
      )
      await userEvent.click(screen.getByRole('button', { name: 'Log in instead' }))

      expect(screen.getByLabelText('Email')).toHaveValue('jane@example.com')
      expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument()
    })

    it('shows the message of a field the API rejected', async () => {
      vi.mocked(requestRegister).mockResolvedValue({
        isSuccess: false,
        errorCode: ErrorCode.UNPROCESSABLE_ENTITY,
        rejectedFields: ['username'],
      })
      await openSignup()

      await submitSignup('jane@example.com', 'a long secret')

      expect(screen.getByLabelText('Username', { exact: false })).toHaveAccessibleDescription(
        'Letters, numbers, - and _ only, no spaces.',
      )
    })

    it('shows a username taken by another account under the field', async () => {
      vi.mocked(requestRegister).mockResolvedValue({
        isSuccess: false,
        errorCode: ErrorCode.USERNAME_TAKEN,
        rejectedFields: [],
      })
      await openSignup()

      await submitSignup('jane@example.com', 'a long secret')

      expect(screen.getByLabelText('Username', { exact: false })).toHaveAccessibleDescription(
        'This username is already taken. Try another one.',
      )
      expect(requestRegister).toHaveBeenCalledOnce()
    })

    it('explains a signup that could not be sent', async () => {
      vi.mocked(requestRegister).mockResolvedValue({
        isSuccess: false,
        errorCode: ClientErrorCode.NETWORK_ERROR,
        rejectedFields: [],
      })
      await openSignup()

      await submitSignup('jane@example.com', 'a long secret')

      expect(await screen.findByRole('alert')).toHaveTextContent("We can't reach Keimêlion")
      expect(screen.getByRole('button', { name: 'Create my account' })).toBeEnabled()
    })

    it('links the terms and privacy policy to the web app', async () => {
      await openSignup()

      expect(screen.getByRole('link', { name: /Terms of use/ })).toHaveAttribute(
        'href',
        'https://app.test/legal#terms',
      )
      expect(screen.getByRole('link', { name: /Privacy policy/ })).toHaveAttribute(
        'href',
        'https://app.test/legal#privacy',
      )
    })

    it('goes back to the login screen', async () => {
      await openSignup()

      await userEvent.click(screen.getByRole('button', { name: 'Log in' }))

      expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    })
  })
})
