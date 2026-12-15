import { browser } from 'wxt/browser'
import { SessionStatuses } from '@/src/auth/session-state'
import { useSession } from '@/src/auth/use-session'
import type { Session } from '@/src/auth/use-session'
import { LoginForm } from './login-form'

export function App(): React.JSX.Element {
  const session = useSession()

  return (
    <main className="popup">
      <p className="brand">Keimêlion</p>
      <PopupContent session={session} />
    </main>
  )
}

interface PopupContentProps {
  session: Session
}

function PopupContent({ session }: PopupContentProps): React.JSX.Element {
  const { state, login, logout, retry } = session
  if (state === null) {
    return <p role="status">{browser.i18n.getMessage('popup_loading')}</p>
  }

  switch (state.status) {
    case SessionStatuses.SIGNED_OUT:
      return <LoginForm onLogin={login} />
    case SessionStatuses.SIGNED_IN:
      return (
        <>
          <p>
            {browser.i18n.getMessage('popup_signed_in_as', state.user.username ?? state.user.email)}
          </p>
          <LogoutButton onLogout={logout} />
        </>
      )
    case SessionStatuses.EMAIL_NOT_VERIFIED:
      return (
        <>
          <p role="alert">
            {browser.i18n.getMessage('popup_email_not_verified', state.user.email)}
          </p>
          <RetryButton onRetry={retry} />
          <LogoutButton onLogout={logout} />
        </>
      )
    case SessionStatuses.UNREACHABLE:
      return (
        <>
          <p role="alert">{browser.i18n.getMessage('error_unreachable')}</p>
          <RetryButton onRetry={retry} />
          <LogoutButton onLogout={logout} />
        </>
      )
  }
}

interface RetryButtonProps {
  onRetry: () => Promise<void>
}

function RetryButton({ onRetry }: RetryButtonProps): React.JSX.Element {
  return (
    <button type="button" onClick={() => void onRetry()}>
      {browser.i18n.getMessage('popup_retry')}
    </button>
  )
}

interface LogoutButtonProps {
  onLogout: () => Promise<void>
}

function LogoutButton({ onLogout }: LogoutButtonProps): React.JSX.Element {
  return (
    <button type="button" className="secondary" onClick={() => void onLogout()}>
      {browser.i18n.getMessage('popup_logout')}
    </button>
  )
}
