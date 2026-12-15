import { LockIcon } from '@/components/icons'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupBody, PopupFooter, PopupShell } from '@/components/popup/popup-shell'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { SessionStatuses } from '@/auth/session-state'
import type { SessionUser } from '@/auth/auth-store'
import { useSession } from '@/auth/use-session'
import type { Session } from '@/auth/use-session'
import { useTranslate } from '@/lib/i18n/use-translate'
import { LoginForm } from './login-form'

export function App(): React.JSX.Element {
  const session = useSession()
  const user = readSignedInUser(session)

  return (
    <PopupShell headerAction={user === null ? null : <UserAvatar user={user} />}>
      <PopupContent session={session} />
    </PopupShell>
  )
}

function readSignedInUser({ state }: Session): SessionUser | null {
  if (state === null || state.status === SessionStatuses.SIGNED_OUT) return null
  if (state.status === SessionStatuses.UNREACHABLE) return null
  return state.user
}

interface UserAvatarProps {
  user: SessionUser
}

function UserAvatar({ user }: UserAvatarProps): React.JSX.Element {
  const name = displayName(user)
  return (
    <Avatar className="size-7" title={name}>
      <AvatarFallback className="bg-paper-lilac text-xs">
        {name.charAt(0).toUpperCase()}
      </AvatarFallback>
    </Avatar>
  )
}

function displayName(user: SessionUser): string {
  return user.username ?? user.email
}

interface PopupContentProps {
  session: Session
}

function PopupContent({ session }: PopupContentProps): React.JSX.Element {
  const t = useTranslate()
  const { state, login, logout, retry } = session
  if (state === null) return <LoadingBody />

  switch (state.status) {
    case SessionStatuses.SIGNED_OUT:
      return <LoginForm onLogin={login} />
    case SessionStatuses.SIGNED_IN:
      return (
        <>
          <PopupBody className="items-center py-6 text-center">
            <h1 className="text-title">
              {t('popup.signed_in_as', { name: displayName(state.user) })}
            </h1>
            <p className="text-small text-muted-foreground">{t('popup.signed_in_hint')}</p>
          </PopupBody>
          <PopupFooter>
            <LogoutButton onLogout={logout} />
          </PopupFooter>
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
            <LogoutButton onLogout={logout} />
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
            <LogoutButton onLogout={logout} />
          </PopupFooter>
        </>
      )
  }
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
