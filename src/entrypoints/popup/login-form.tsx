import { useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { loginRequestSchema } from '@keimelion/sdk/schemas'
import type { LoginRequestInput } from '@keimelion/sdk/schemas'
import { LineIconWeights, LockIcon } from '@/components/icons'
import { GiftTile } from '@/components/popup/gift-tile'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupField } from '@/components/popup/popup-field'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { WebAppLink } from '@/components/popup/web-app-link'
import { PasswordInput } from '@/components/shared/password-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import { WebAppPaths } from '@/lib/web-app'
import { SwitchScreenButton } from './switch-screen-button'

interface LoginFormProps {
  onLogin: (input: LoginRequestInput) => Promise<string | null>
  onShowSignup: () => void
  // Filled in when the user comes from a signup refused because the email is taken, or after the
  // session expired
  defaultEmail: string
  // The API refused the stored session for good: the form asks to log in again (mockup EXT 18)
  isSessionExpired: boolean
}

interface LoginFormErrors {
  email: MessageId | null
  password: MessageId | null
  form: MessageId | null
}

const NO_ERRORS: LoginFormErrors = { email: null, password: null, form: null }

export function LoginForm({
  onLogin,
  onShowSignup,
  defaultEmail,
  isSessionExpired,
}: LoginFormProps): React.JSX.Element {
  const t = useTranslate()
  const [errors, setErrors] = useState(NO_ERRORS)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function submit(form: HTMLFormElement): Promise<void> {
    const parsed = loginRequestSchema.safeParse(Object.fromEntries(new FormData(form)))
    if (!parsed.success) {
      setErrors(buildFieldErrors(parsed.error.issues.map((issue) => issue.path[0])))
      return
    }
    setErrors(NO_ERRORS)
    setIsSubmitting(true)
    const errorCode = await onLogin(parsed.data)
    if (errorCode === null) return
    setErrors({ ...NO_ERRORS, form: describeLoginError(errorCode) })
    setIsSubmitting(false)
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    void submit(event.currentTarget)
  }

  const hasFormError = errors.form !== null

  return (
    <form onSubmit={handleSubmit} noValidate className="contents">
      <PopupBody>
        {isSessionExpired ? (
          <SessionExpiredHeader hasFormError={hasFormError} />
        ) : (
          <LoginHeader hasFormError={hasFormError} />
        )}
        {errors.form === null ? null : <PopupAlert>{t(errors.form)}</PopupAlert>}
        <PopupField
          label={t('login.email_label')}
          hint={null}
          error={errors.email === null ? null : t(errors.email)}
          renderInput={(inputProps) => (
            <Input
              {...inputProps}
              name="email"
              type="email"
              autoComplete="username"
              defaultValue={defaultEmail}
            />
          )}
        />
        <PopupField
          label={t('login.password_label')}
          hint={null}
          error={errors.password === null ? null : t(errors.password)}
          renderInput={(inputProps) => (
            <PasswordInput
              {...inputProps}
              name="password"
              autoComplete="current-password"
              autoFocus={defaultEmail !== ''}
            />
          )}
        />
        <WebAppLink
          path={WebAppPaths.FORGOT_PASSWORD}
          hasExternalIcon={false}
          className="self-end text-small"
        >
          {t('login.forgot_password')}
        </WebAppLink>
      </PopupBody>
      <PopupFooter>
        <Button type="submit" isLoading={isSubmitting} className="w-full">
          {t(isSessionExpired ? 'login.log_in_again' : 'login.submit')}
        </Button>
        {isSessionExpired ? null : (
          <p className="text-center text-small text-muted-foreground">
            {t('login.no_account')}{' '}
            <SwitchScreenButton onClick={onShowSignup}>
              {t('login.create_account')}
            </SwitchScreenButton>
          </p>
        )}
      </PopupFooter>
    </form>
  )
}

interface FormHeaderProps {
  // An error banner takes the room of the illustration and the subtitle
  hasFormError: boolean
}

function LoginHeader({ hasFormError }: FormHeaderProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center gap-1 pt-2 pb-1 text-center">
      {hasFormError ? null : <GiftTile />}
      <p className="mt-2 font-hand text-[22px] leading-[22px] font-semibold text-hand">
        {t('login.kicker')}
      </p>
      <h1 className="text-2xl">{t('login.title')}</h1>
      {hasFormError ? null : (
        <p className="text-small text-muted-foreground">{t('login.subtitle')}</p>
      )}
    </div>
  )
}

function SessionExpiredHeader({ hasFormError }: FormHeaderProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <div className="flex flex-col items-center gap-1.5 py-2.5 text-center">
      <LockIcon weight={LineIconWeights.MEDIUM} className="size-8.5" />
      <h1 className="text-xl">{t('login.session_expired_title')}</h1>
      {hasFormError ? null : (
        <p className="text-small text-muted-foreground">{t('login.session_expired_subtitle')}</p>
      )}
    </div>
  )
}

function buildFieldErrors(invalidFields: (PropertyKey | undefined)[]): LoginFormErrors {
  return {
    email: invalidFields.includes('email') ? 'login.email_invalid' : null,
    password: invalidFields.includes('password') ? 'login.password_required' : null,
    form: null,
  }
}

function describeLoginError(errorCode: string): MessageId {
  switch (errorCode) {
    case ErrorCode.UNAUTHORIZED:
      return 'login.wrong_credentials'
    case ErrorCode.EMAIL_NOT_VERIFIED:
      return 'login.email_not_verified'
    case ErrorCode.ACCOUNT_BANNED:
      return 'login.account_banned'
    case ErrorCode.RATE_LIMIT_EXCEEDED:
      return 'login.too_many_attempts'
    case ClientErrorCode.NETWORK_ERROR:
    case ClientErrorCode.TIMEOUT:
      return 'error.unreachable'
    default:
      return 'error.unexpected'
  }
}
