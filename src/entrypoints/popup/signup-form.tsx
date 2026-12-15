import { useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import {
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  USERNAME_MAX_LENGTH,
  registerRequestSchema,
} from '@keimelion/sdk/schemas'
import type { RegisterRequestInput } from '@keimelion/sdk/schemas'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupField } from '@/components/popup/popup-field'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { WebAppLink } from '@/components/popup/web-app-link'
import { PasswordInput } from '@/components/shared/password-input'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { AuthFailure } from '@/auth/session-state'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { TranslateFn } from '@/lib/i18n/use-translate'
import { useTranslateRich } from '@/lib/i18n/use-translate-rich'
import { WebAppPaths } from '@/lib/web-app'
import { SwitchScreenButton } from './switch-screen-button'

interface SignupFormProps {
  onRegister: (input: RegisterRequestInput) => Promise<AuthFailure | null>
  // Back to the login screen, with the email typed here
  onShowLogin: (email: string) => void
}

const SignupFields = {
  USERNAME: 'username',
  EMAIL: 'email',
  PASSWORD: 'password',
} as const

type SignupField = (typeof SignupFields)[keyof typeof SignupFields]

const SIGNUP_FIELDS: readonly SignupField[] = Object.values(SignupFields)

interface SignupFormErrors {
  username: string | null
  email: string | null
  password: string | null
  form: MessageId | null
  isEmailTaken: boolean
}

const NO_ERRORS: SignupFormErrors = {
  username: null,
  email: null,
  password: null,
  form: null,
  isEmailTaken: false,
}

// Zod's issue code for a string above its maximum length
const TOO_BIG_ISSUE_CODE = 'too_big'

export function SignupForm({ onRegister, onShowLogin }: SignupFormProps): React.JSX.Element {
  const t = useTranslate()
  const [errors, setErrors] = useState(NO_ERRORS)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [email, setEmail] = useState('')

  async function submit(form: HTMLFormElement): Promise<void> {
    const values = readSignupValues(new FormData(form))
    const parsed = registerRequestSchema.safeParse(values)
    if (!parsed.success) {
      const rejected = parsed.error.issues.map((issue) => ({
        field: issue.path[0],
        isTooLong: issue.code === TOO_BIG_ISSUE_CODE,
      }))
      setErrors(buildFieldErrors(t, values, rejected))
      return
    }
    setErrors(NO_ERRORS)
    setIsSubmitting(true)
    const failure = await onRegister(parsed.data)
    if (failure === null) return
    setErrors(describeSignupFailure(t, values, failure))
    setIsSubmitting(false)
  }

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    void submit(event.currentTarget)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="contents">
      <PopupBody>
        <div className="flex flex-col items-center gap-1 pt-2 pb-1 text-center">
          <p className="font-hand text-[22px] leading-[22px] font-semibold text-hand">
            {t('signup.kicker')}
          </p>
          <h1 className="text-2xl">{t('signup.title')}</h1>
        </div>
        {errors.form === null ? null : <PopupAlert>{t(errors.form)}</PopupAlert>}
        <PopupField
          label={
            <>
              {t('signup.username_label')}{' '}
              <span className="font-normal">({t('signup.username_optional')})</span>
            </>
          }
          hint={null}
          error={errors.username}
          renderInput={(inputProps) => (
            <Input {...inputProps} name="username" type="text" autoComplete="username" />
          )}
        />
        <PopupField
          label={t('login.email_label')}
          hint={null}
          error={
            errors.isEmailTaken ? (
              <>
                {t('signup.email_taken')}{' '}
                <SwitchScreenButton
                  onClick={() => {
                    onShowLogin(email)
                  }}
                >
                  {t('signup.log_in_instead')}
                </SwitchScreenButton>
              </>
            ) : (
              errors.email
            )
          }
          renderInput={(inputProps) => (
            <Input
              {...inputProps}
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => {
                setEmail(event.currentTarget.value)
              }}
            />
          )}
        />
        <PopupField
          label={t('login.password_label')}
          hint={t('signup.password_hint', { min: MIN_PASSWORD_LENGTH })}
          error={errors.password}
          renderInput={(inputProps) => (
            <PasswordInput {...inputProps} name="password" autoComplete="new-password" />
          )}
        />
        <SignupTerms />
      </PopupBody>
      <PopupFooter>
        <Button type="submit" isLoading={isSubmitting} className="w-full">
          {t('signup.submit')}
        </Button>
        <p className="text-center text-small text-muted-foreground">
          {t('signup.have_account')}{' '}
          <SwitchScreenButton
            onClick={() => {
              onShowLogin(email)
            }}
          >
            {t('signup.log_in')}
          </SwitchScreenButton>
        </p>
      </PopupFooter>
    </form>
  )
}

function SignupTerms(): React.JSX.Element {
  const translateRich = useTranslateRich()
  return (
    <p className="text-xs text-muted-foreground">
      {translateRich('signup.terms', {
        terms: (chunks) => (
          <WebAppLink path={WebAppPaths.TERMS_OF_USE} hasExternalIcon={false} className="underline">
            {chunks}
          </WebAppLink>
        ),
        privacy: (chunks) => (
          <WebAppLink path={WebAppPaths.PRIVACY} hasExternalIcon={false} className="underline">
            {chunks}
          </WebAppLink>
        ),
      })}
    </p>
  )
}

interface SignupValues {
  username: string | null
  email: string
  password: string
}

function readSignupValues(formData: FormData): SignupValues {
  const username = readText(formData, SignupFields.USERNAME).trim()
  return {
    // The username is optional: an empty field sends none
    username: username === '' ? null : username,
    email: readText(formData, SignupFields.EMAIL),
    password: readText(formData, SignupFields.PASSWORD),
  }
}

function readText(formData: FormData, field: SignupField): string {
  const value = formData.get(field)
  return typeof value === 'string' ? value : ''
}

interface RejectedField {
  field: PropertyKey | undefined
  isTooLong: boolean
}

function buildFieldErrors(
  t: TranslateFn,
  values: SignupValues,
  rejected: RejectedField[],
): SignupFormErrors {
  const findRejection = (field: SignupField): RejectedField | undefined =>
    rejected.find((rejection) => rejection.field === field)
  const username = findRejection(SignupFields.USERNAME)
  const password = findRejection(SignupFields.PASSWORD)
  return {
    ...NO_ERRORS,
    username: username === undefined ? null : describeUsernameError(t, values),
    email: findRejection(SignupFields.EMAIL) === undefined ? null : t('login.email_invalid'),
    password: password === undefined ? null : describePasswordError(t, password.isTooLong),
  }
}

function describeUsernameError(t: TranslateFn, values: SignupValues): string {
  if ((values.username?.length ?? 0) > USERNAME_MAX_LENGTH) {
    return t('signup.username_too_long', { max: USERNAME_MAX_LENGTH })
  }
  return t('signup.username_invalid')
}

function describePasswordError(t: TranslateFn, isTooLong: boolean): string {
  if (isTooLong) return t('signup.password_too_long', { max: MAX_PASSWORD_LENGTH })
  return t('signup.password_too_short', { min: MIN_PASSWORD_LENGTH })
}

function describeSignupFailure(
  t: TranslateFn,
  values: SignupValues,
  failure: AuthFailure,
): SignupFormErrors {
  if (failure.errorCode === ErrorCode.CONFLICT) return { ...NO_ERRORS, isEmailTaken: true }
  if (failure.errorCode === ErrorCode.USERNAME_TAKEN) {
    return { ...NO_ERRORS, username: t('signup.username_taken') }
  }
  const rejected = SIGNUP_FIELDS.filter((field) => failure.rejectedFields.includes(field)).map(
    (field) => ({ field, isTooLong: values.password.length > MAX_PASSWORD_LENGTH }),
  )
  if (rejected.length > 0) return buildFieldErrors(t, values, rejected)
  return { ...NO_ERRORS, form: describeRequestError(failure.errorCode) }
}

function describeRequestError(errorCode: string): MessageId {
  switch (errorCode) {
    case ErrorCode.RATE_LIMIT_EXCEEDED:
      return 'login.too_many_attempts'
    case ClientErrorCode.NETWORK_ERROR:
    case ClientErrorCode.TIMEOUT:
      return 'error.unreachable'
    default:
      return 'error.unexpected'
  }
}
