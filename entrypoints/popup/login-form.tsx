import { useState } from 'react'
import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { loginRequestSchema } from '@keimelion/sdk/schemas'
import type { LoginRequestInput } from '@keimelion/sdk/schemas'
import { browser } from 'wxt/browser'

interface LoginFormProps {
  onLogin: (input: LoginRequestInput) => Promise<string | null>
}

interface LoginFormErrors {
  email: string | null
  password: string | null
  form: string | null
}

const NO_ERRORS: LoginFormErrors = { email: null, password: null, form: null }

export function LoginForm({ onLogin }: LoginFormProps): React.JSX.Element {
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

  return (
    <form onSubmit={handleSubmit} noValidate>
      <h1>{browser.i18n.getMessage('login_title')}</h1>
      <LoginField
        name="email"
        type="email"
        autoComplete="username"
        label={browser.i18n.getMessage('login_email_label')}
        error={errors.email}
      />
      <LoginField
        name="password"
        type="password"
        autoComplete="current-password"
        label={browser.i18n.getMessage('login_password_label')}
        error={errors.password}
      />
      {errors.form !== null && (
        <p role="alert" className="error">
          {errors.form}
        </p>
      )}
      <button type="submit" disabled={isSubmitting}>
        {browser.i18n.getMessage('login_submit')}
      </button>
    </form>
  )
}

interface LoginFieldProps {
  name: keyof LoginRequestInput
  type: 'email' | 'password'
  autoComplete: string
  label: string
  error: string | null
}

function LoginField({
  name,
  type,
  autoComplete,
  label,
  error,
}: LoginFieldProps): React.JSX.Element {
  const errorId = `${name}-error`

  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error !== null}
        aria-describedby={error === null ? undefined : errorId}
      />
      {error !== null && (
        <p id={errorId} className="error">
          {error}
        </p>
      )}
    </div>
  )
}

function buildFieldErrors(invalidFields: (PropertyKey | undefined)[]): LoginFormErrors {
  return {
    email: invalidFields.includes('email') ? browser.i18n.getMessage('login_email_invalid') : null,
    password: invalidFields.includes('password')
      ? browser.i18n.getMessage('login_password_required')
      : null,
    form: null,
  }
}

function describeLoginError(errorCode: string): string {
  switch (errorCode) {
    case ErrorCode.UNAUTHORIZED:
      return browser.i18n.getMessage('login_wrong_credentials')
    case ErrorCode.EMAIL_NOT_VERIFIED:
      return browser.i18n.getMessage('login_email_not_verified')
    case ErrorCode.ACCOUNT_BANNED:
      return browser.i18n.getMessage('login_account_banned')
    case ErrorCode.RATE_LIMIT_EXCEEDED:
      return browser.i18n.getMessage('login_too_many_attempts')
    case ClientErrorCode.NETWORK_ERROR:
    case ClientErrorCode.TIMEOUT:
      return browser.i18n.getMessage('error_unreachable')
    default:
      return browser.i18n.getMessage('error_unexpected')
  }
}
