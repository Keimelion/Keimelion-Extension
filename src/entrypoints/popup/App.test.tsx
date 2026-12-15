import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { requestLogin, requestLogout, requestSessionState } from '@/auth/session-messages'
import { SessionStatuses } from '@/auth/session-state'
import type { SessionState } from '@/auth/session-state'
import { SESSION_USER } from '@/test/api-mock'
import { renderWithIntl } from '@/test/test-utils'
import { App } from './App'

vi.mock('@/auth/session-messages', () => ({
  requestSessionState: vi.fn(),
  requestLogin: vi.fn(),
  requestLogout: vi.fn(),
}))

const SIGNED_IN: SessionState = { status: SessionStatuses.SIGNED_IN, user: SESSION_USER }
const SIGNED_OUT: SessionState = { status: SessionStatuses.SIGNED_OUT }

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
    vi.mocked(requestLogout).mockReset()
  })

  it('signs in from the form', async () => {
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
    renderWithIntl(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect(
      await screen.findByRole('heading', { name: `Signed in as ${SESSION_USER.username ?? ''}` }),
    ).toBeInTheDocument()
    expect(requestLogin).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'secret' })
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
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: false, errorCode })
    renderWithIntl(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Log in' })).toBeEnabled()
  })

  it('links to the web app to sign up or reset the password, in a new tab', async () => {
    renderWithIntl(<App />)

    const signup = await screen.findByRole('link', { name: /Create an account/ })
    const forgotPassword = screen.getByRole('link', { name: /Forgot password\?/ })

    expect(signup).toHaveAttribute('href', 'https://app.test/auth/signup')
    expect(signup).toHaveAttribute('target', '_blank')
    expect(forgotPassword).toHaveAttribute('href', 'https://app.test/auth/forgot-password')
  })

  it('shows the user initial in the header once signed in', async () => {
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    renderWithIntl(<App />)

    expect(await screen.findByTitle(SESSION_USER.username ?? '')).toHaveTextContent(
      (SESSION_USER.username ?? '').charAt(0).toUpperCase(),
    )
  })

  it('returns to the login form after a logout', async () => {
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    vi.mocked(requestLogout).mockResolvedValue(SIGNED_OUT)
    renderWithIntl(<App />)

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })

  it('offers a retry when the session cannot be checked', async () => {
    vi.mocked(requestSessionState).mockRejectedValueOnce(new Error('No receiver'))
    renderWithIntl(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent("We can't reach Keimêlion")
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument()
  })
})
