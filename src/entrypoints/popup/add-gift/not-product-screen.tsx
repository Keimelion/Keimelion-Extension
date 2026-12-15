import { SearchIcon } from '@/components/icons'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { WebAppLink } from '@/components/popup/web-app-link'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/lib/i18n/use-translate'
import { WebAppPaths } from '@/lib/web-app'

interface NotProductScreenProps {
  onAddByHand: () => void
}

export function NotProductScreen({ onAddByHand }: NotProductScreenProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <PopupBody className="items-center gap-2 px-6 pt-10 text-center">
        <span className="flex size-22 items-center justify-center rounded-3xl bg-sunken">
          <SearchIcon className="size-10" />
        </span>
        <p className="mt-1.5 font-hand text-[22px] leading-6 text-hand">
          {t('gift.not_product_kicker')}
        </p>
        <h1 className="text-[22px] leading-[26px]">{t('gift.not_product_title')}</h1>
        <p className="text-sm text-muted-foreground">{t('gift.not_product_hint')}</p>
      </PopupBody>
      <PopupFooter>
        <Button variant="ghost" className="w-full" onClick={onAddByHand}>
          {t('gift.add_by_hand')}
        </Button>
        <WebAppLink path={WebAppPaths.LISTS} hasExternalIcon className="self-center text-small">
          {t('gift.open_my_lists')}
        </WebAppLink>
      </PopupFooter>
    </>
  )
}
