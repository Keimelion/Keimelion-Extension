import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/lib/i18n/use-translate'
import { GiftPreview } from './gift-preview'
import type { GiftValues } from './gift-values'

interface NoListScreenProps {
  values: GiftValues
  onCreateList: () => void
}

export function NoListScreen({ values, onCreateList }: NoListScreenProps): React.JSX.Element {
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
        <Button className="w-full" onClick={onCreateList}>
          {t('gift.create_first_list')}
        </Button>
      </PopupFooter>
    </>
  )
}
