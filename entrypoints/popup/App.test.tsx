import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { requestLogin, requestLogout, requestSessionState } from '@/src/auth/session-messages'
import { SessionStatuses } from '@/src/auth/session-state'
import type { SessionState } from '@/src/auth/session-state'
import { SESSION_USER } from '@/src/test/api-mock'
import { App } from './App'

vi.mock('@/src/auth/session-messages', () => ({
  requestSessionState: vi.fn(),
  requestLogin: vi.fn(),
  requestLogout: vi.fn(),
}))

const SIGNED_IN: SessionState = { status: SessionStatuses.SIGNED_IN, user: SESSION_USER }
const SIGNED_OUT: SessionState = { status: SessionStatuses.SIGNED_OUT }

async function submitCredentials(email: string, password: string): Promise<void> {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('login_email_label'), email)
  if (password !== '') await user.type(screen.getByLabelText('login_password_label'), password)
  await user.click(screen.getByRole('button', { name: 'login_submit' }))
}

describe('App', () => {
  beforeEach(() => {
    vi.mocked(requestSessionState).mockReset().mockResolvedValue(SIGNED_OUT)
    vi.mocked(requestLogin).mockReset()
    vi.mocked(requestLogout).mockReset()
  })

  it('signs in from the form', async () => {
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: true, state: SIGNED_IN })
    render(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect(await screen.findByText('popup_signed_in_as')).toBeDefined()
    expect(requestLogin).toHaveBeenCalledWith({ email: 'jane@example.com', password: 'secret' })
  })

  it('shows field errors without calling the background', async () => {
    render(<App />)

    await submitCredentials('not-an-email', '')

    expect(await screen.findByText('login_email_invalid')).toBeDefined()
    expect(screen.getByText('login_password_required')).toBeDefined()
    expect(requestLogin).not.toHaveBeenCalled()
  })

  it.each([
    [ErrorCode.UNAUTHORIZED, 'login_wrong_credentials'],
    [ErrorCode.EMAIL_NOT_VERIFIED, 'login_email_not_verified'],
    [ErrorCode.ACCOUNT_BANNED, 'login_account_banned'],
    [ErrorCode.RATE_LIMIT_EXCEEDED, 'login_too_many_attempts'],
    [ClientErrorCode.NETWORK_ERROR, 'error_unreachable'],
    [ErrorCode.INTERNAL_ERROR, 'error_unexpected'],
  ])('explains a login refused with %s and lets the user retry', async (errorCode, message) => {
    vi.mocked(requestLogin).mockResolvedValue({ isSuccess: false, errorCode })
    render(<App />)

    await submitCredentials('jane@example.com', 'secret')

    expect((await screen.findByRole('alert')).textContent).toBe(message)
    expect(screen.getByRole('button', { name: 'login_submit' }).hasAttribute('disabled')).toBe(
      false,
    )
  })

  it('returns to the login form after a logout', async () => {
    vi.mocked(requestSessionState).mockResolvedValue(SIGNED_IN)
    vi.mocked(requestLogout).mockResolvedValue(SIGNED_OUT)
    render(<App />)

    await userEvent.click(await screen.findByRole('button', { name: 'popup_logout' }))

    expect(await screen.findByRole('button', { name: 'login_submit' })).toBeDefined()
  })

  it('offers a retry when the session cannot be checked', async () => {
    vi.mocked(requestSessionState).mockRejectedValueOnce(new Error('No receiver'))
    render(<App />)

    await userEvent.click(await screen.findByRole('button', { name: 'popup_retry' }))

    expect(await screen.findByRole('button', { name: 'login_submit' })).toBeDefined()
  })
})
