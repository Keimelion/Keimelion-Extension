import { useState } from 'react'
import type { RegisterRequestInput } from '@keimelion/sdk/schemas'
import { useAccount } from '@/account/use-account'
import { LockIcon, MailIcon } from '@/components/icons'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupBody, PopupFooter, PopupShell } from '@/components/popup/popup-shell'
import { Callout, CalloutTones } from '@/components/shared/callout'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SessionStatuses } from '@/auth/session-state'
import type { AuthFailure } from '@/auth/session-state'
import type { SessionUser } from '@/auth/auth-store'
import { useSession } from '@/auth/use-session'
import type { Session } from '@/auth/use-session'
import { useTranslate } from '@/lib/i18n/use-translate'
import { useTranslateRich } from '@/lib/i18n/use-translate-rich'
import { AccountMenu } from './account-menu'
import { AddGiftScreen } from './add-gift/add-gift-screen'
import { LoginForm } from './login-form'
import { SignupForm } from './signup-form'

export function App(): React.JSX.Element {
  const session = useSession()
  const accountUser = useAccount(
    session.state?.status === SessionStatuses.SIGNED_IN ? session.state.user.id : null,
  )
  const user = accountUser ?? readSignedInUser(session)

  return (
    <PopupShell
      headerAction={user === null ? null : <AccountMenu user={user} onLogout={session.logout} />}
    >
      <PopupContent session={session} />
    </PopupShell>
  )
}

function readSignedInUser({ state }: Session): SessionUser | null {
  if (state === null) return null
  if (state.status === SessionStatuses.SIGNED_IN) return state.user
  if (state.status === SessionStatuses.EMAIL_NOT_VERIFIED) return state.user
  return null
}

interface PopupContentProps {
  session: Session
}

function PopupContent({ session }: PopupContentProps): React.JSX.Element {
  const t = useTranslate()
  const { state, login, register, logout, retry } = session
  // Set while a signup is sent, so the signed-in screen tells to check the inbox
  const [signedUpEmail, setSignedUpEmail] = useState<string | null>(null)

  async function signUp(input: RegisterRequestInput): Promise<AuthFailure | null> {
    setSignedUpEmail(input.email)
    const failure = await register(input)
    if (failure !== null) setSignedUpEmail(null)
    return failure
  }

  async function logOut(): Promise<void> {
    setSignedUpEmail(null)
    await logout()
  }

  if (state === null) return <LoadingBody />

  switch (state.status) {
    case SessionStatuses.SIGNED_OUT:
      return <AuthScreens onLogin={login} onRegister={signUp} expiredEmail={null} />
    case SessionStatuses.SESSION_EXPIRED:
      return <AuthScreens onLogin={login} onRegister={signUp} expiredEmail={state.email} />
    case SessionStatuses.SIGNED_IN:
      return (
        <>
          {signedUpEmail !== state.user.email ? null : (
            <div className="px-4 pt-4">
              <CheckInboxNotice email={signedUpEmail} />
            </div>
          )}
          <AddGiftScreen onSessionLost={retry} />
        </>
      )
    case SessionStatuses.EMAIL_NOT_VERIFIED:
      return (
        <>
          <PopupBody>
            <PopupAlert icon={LockIcon}>
              {t('popup.email_not_verified', { email: state.user.email })}
            </PopupAlert>
          </PopupBody>
          <PopupFooter>
            <RetryButton onRetry={retry} />
            <LogoutButton onLogout={logOut} />
          </PopupFooter>
        </>
      )
    case SessionStatuses.UNREACHABLE:
      return (
        <>
          <PopupBody>
            <PopupAlert>{t('error.unreachable')}</PopupAlert>
          </PopupBody>
          <PopupFooter>
            <RetryButton onRetry={retry} />
            <LogoutButton onLogout={logOut} />
          </PopupFooter>
        </>
      )
  }
}

const AuthScreenKinds = {
  LOGIN: 'login',
  SIGNUP: 'signup',
} as const

type AuthScreenKind = (typeof AuthScreenKinds)[keyof typeof AuthScreenKinds]

interface AuthScreensProps {
  onLogin: (input: { email: string; password: string }) => Promise<string | null>
  onRegister: (input: RegisterRequestInput) => Promise<AuthFailure | null>
  // The email of the session the API refused for good, null for a plain login
  expiredEmail: string | null
}

function AuthScreens({ onLogin, onRegister, expiredEmail }: AuthScreensProps): React.JSX.Element {
  const [screen, setScreen] = useState<AuthScreenKind>(AuthScreenKinds.LOGIN)
  const [loginEmail, setLoginEmail] = useState(expiredEmail ?? '')

  if (screen === AuthScreenKinds.SIGNUP) {
    return (
      <SignupForm
        onRegister={onRegister}
        onShowLogin={(email) => {
          setLoginEmail(email)
          setScreen(AuthScreenKinds.LOGIN)
        }}
      />
    )
  }
  return (
    <LoginForm
      // A new email remounts the form, whose fields are uncontrolled
      key={loginEmail}
      onLogin={onLogin}
      onShowSignup={() => {
        setScreen(AuthScreenKinds.SIGNUP)
      }}
      defaultEmail={loginEmail}
      isSessionExpired={expiredEmail !== null}
    />
  )
}

interface CheckInboxNoticeProps {
  email: string
}

function CheckInboxNotice({ email }: CheckInboxNoticeProps): React.JSX.Element {
  const t = useTranslate()
  const translateRich = useTranslateRich()
  return (
    <Callout
      tone={CalloutTones.INFO}
      title={t('popup.check_inbox_title')}
      kicker={null}
      icon={MailIcon}
      action={null}
      onDismiss={null}
    >
      {translateRich('popup.check_inbox', {
        email,
        strong: (chunks) => <strong className="break-all">{chunks}</strong>,
      })}
    </Callout>
  )
}

function LoadingBody(): React.JSX.Element {
  const t = useTranslate()
  return (
    <PopupBody>
      <p role="status" className="sr-only">
        {t('popup.loading')}
      </p>
      <Skeleton className="h-6 w-2/3" />
      <Skeleton className="h-[42px]" />
      <Skeleton className="h-[42px]" />
    </PopupBody>
  )
}

interface RetryButtonProps {
  onRetry: () => Promise<void>
}

function RetryButton({ onRetry }: RetryButtonProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <Button className="w-full" onClick={() => void onRetry()}>
      {t('popup.retry')}
    </Button>
  )
}

interface LogoutButtonProps {
  onLogout: () => Promise<void>
}

function LogoutButton({ onLogout }: LogoutButtonProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <Button variant="ghost" className="w-full" onClick={() => void onLogout()}>
      {t('popup.logout')}
    </Button>
  )
}
