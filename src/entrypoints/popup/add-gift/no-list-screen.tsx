import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/lib/i18n/use-translate'
import { WebAppPaths, buildWebAppUrl } from '@/lib/web-app'
import { GiftPreview } from './gift-preview'
import type { GiftValues } from './gift-values'

interface NoListScreenProps {
  values: GiftValues
}

// Lists are created in the web app for now.
export function NoListScreen({ values }: NoListScreenProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <PopupBody>
        {values.name === '' ? null : <GiftPreview values={values} onEdit={null} />}
        <div className="flex flex-col gap-1 rounded-2xl border-2 border-dashed border-brand/40 p-4 text-center">
          <p className="font-hand text-[22px] leading-6 text-hand">{t('gift.no_list_kicker')}</p>
          <p className="text-sm">{t('gift.no_list_hint')}</p>
        </div>
      </PopupBody>
      <PopupFooter>
        <Button asChild className="w-full">
          <a href={buildWebAppUrl(WebAppPaths.NEW_LIST)} target="_blank" rel="noreferrer">
            {t('gift.create_first_list')}
            <span className="sr-only">({t('common.opens_in_new_tab')})</span>
          </a>
        </Button>
      </PopupFooter>
    </>
  )
}
