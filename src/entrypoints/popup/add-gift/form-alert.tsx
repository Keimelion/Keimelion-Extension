import { ClientErrorCode } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import { LockIcon } from '@/components/icons'
import { PopupAlert } from '@/components/popup/popup-alert'
import { useTranslate } from '@/lib/i18n/use-translate'

export interface FormAlert {
  // Names the list the user lost access to, null for any other failure
  lostListTitle: string | null
  errorCode: string
}

interface FormAlertMessageProps {
  alert: FormAlert
}

export function FormAlertMessage({ alert }: FormAlertMessageProps): React.JSX.Element {
  const t = useTranslate()
  if (alert.lostListTitle !== null) {
    return (
      <PopupAlert
        icon={LockIcon}
        title={t('gift.not_editable_title', { list: alert.lostListTitle })}
      >
        {t('gift.not_editable')}
      </PopupAlert>
    )
  }
  if (isOffline(alert.errorCode)) {
    return <PopupAlert title={t('gift.offline_title')}>{t('gift.offline')}</PopupAlert>
  }
  if (alert.errorCode === ErrorCode.RATE_LIMIT_EXCEEDED) {
    return <PopupAlert>{t('gift.rate_limited')}</PopupAlert>
  }
  return <PopupAlert>{t('error.unexpected')}</PopupAlert>
}

export function isOffline(errorCode: string): boolean {
  return errorCode === ClientErrorCode.NETWORK_ERROR || errorCode === ClientErrorCode.TIMEOUT
}
