import { useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { loginRequestSchema } from '@keimelion/sdk/schemas'
import type { LoginRequestInput } from '@keimelion/sdk/schemas'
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
  // Filled in when the user comes from a signup refused because the email is taken
  defaultEmail: string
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
          {t('login.submit')}
        </Button>
        <p className="text-center text-small text-muted-foreground">
          {t('login.no_account')}{' '}
          <SwitchScreenButton onClick={onShowSignup}>
            {t('login.create_account')}
          </SwitchScreenButton>
        </p>
      </PopupFooter>
    </form>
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
