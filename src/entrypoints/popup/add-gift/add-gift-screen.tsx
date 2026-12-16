import { useEffect, useState } from 'react'
import { ErrorCode } from '@keimelion/sdk/enums'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Button } from '@/components/ui/button'
import { useLists } from '@/gifts/use-lists'
import { useTranslate } from '@/lib/i18n/use-translate'
import { PageReadStatuses, useActiveTabProduct } from '@/product/use-active-tab-product'
import { GiftForm } from './gift-form'
import { toGiftValues } from './gift-values'
import { NoListScreen } from './no-list-screen'
import { NotProductScreen } from './not-product-screen'
import { ReadingScreen } from './reading-screen'

interface AddGiftScreenProps {
  // The API refused the session for good: the caller checks it again and shows the login
  onSessionLost: () => Promise<void>
}

export function AddGiftScreen({ onSessionLost }: AddGiftScreenProps): React.JSX.Element {
  const t = useTranslate()
  const pageRead = useActiveTabProduct()
  const { result, reload } = useLists()
  const [isByHand, setIsByHand] = useState(false)

  const isSessionLost =
    result !== null && !result.isSuccess && result.failure.errorCode === ErrorCode.UNAUTHORIZED
  useEffect(() => {
    if (isSessionLost) void onSessionLost()
  }, [isSessionLost, onSessionLost])

  if (pageRead.status === PageReadStatuses.READING || result === null || isSessionLost) {
    return <ReadingScreen />
  }
  if (!result.isSuccess) {
    return (
      <>
        <PopupBody>
          <PopupAlert>{t('error.unreachable')}</PopupAlert>
        </PopupBody>
        <PopupFooter>
          <Button className="w-full" onClick={() => void reload()}>
            {t('popup.retry')}
          </Button>
        </PopupFooter>
      </>
    )
  }
  if (pageRead.status === PageReadStatuses.UNREADABLE && !isByHand) {
    return (
      <NotProductScreen
        onAddByHand={() => {
          setIsByHand(true)
        }}
      />
    )
  }
  const draft = pageRead.status === PageReadStatuses.READ ? pageRead.draft : null
  if (result.data.lists.length === 0) return <NoListScreen values={toGiftValues(draft)} />
  return <GiftForm draft={draft} options={result.data} onSessionLost={onSessionLost} />
}
