import { BowIcon } from '@/components/icons'
import { PopupBody } from '@/components/popup/popup-shell'
import { Skeleton } from '@/components/ui/skeleton'
import { useTranslate } from '@/lib/i18n/use-translate'

export function ReadingScreen(): React.JSX.Element {
  const t = useTranslate()
  return (
    <PopupBody>
      <div className="flex items-center gap-3">
        <span className="flex size-24 shrink-0 items-center justify-center rounded-[14px] bg-sunken">
          <BowIcon className="size-10 text-brand" />
        </span>
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-3 w-2/5" />
        </div>
      </div>
      <p role="status" className="text-center font-hand text-[22px] leading-6 text-hand">
        {t('gift.reading')}
      </p>
      <Skeleton className="h-14 rounded-[14px]" />
      <Skeleton className="h-[42px] rounded-xl" />
    </PopupBody>
  )
}
