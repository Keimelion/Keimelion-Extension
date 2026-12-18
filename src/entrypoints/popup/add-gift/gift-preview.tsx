import { scrapedPriceSchema } from '@keimelion/sdk/schemas'
import { EditIcon, LinkIcon } from '@/components/icons'
import { formatPrice } from '@/lib/format'
import { useTranslate } from '@/lib/i18n/use-translate'
import { GiftImage } from './gift-image'
import type { GiftValues } from './gift-values'

interface GiftPreviewProps {
  values: GiftValues
  // null hides the button, when there is nothing left to edit
  onEdit: (() => void) | null
}

export function GiftPreview({ values, onEdit }: GiftPreviewProps): React.JSX.Element {
  const t = useTranslate()
  const price = scrapedPriceSchema.safeParse(values.price)
  const shop = readShopDomain(values.sourceUrl)
  return (
    <div className="flex items-center gap-3">
      <GiftImage url={values.photo ?? values.imageUrl} />
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
        <h1 className="line-clamp-2 font-sans text-base leading-5 font-bold tracking-normal break-words">
          {values.name}
        </h1>
        {price.success ? (
          <p className="font-mono text-small">{formatPrice(price.data, values.currency)}</p>
        ) : null}
        {shop === null ? null : (
          <p className="flex max-w-full items-center gap-1 font-mono text-[11px] text-muted-foreground">
            <LinkIcon className="size-3 shrink-0" />
            <span className="truncate">{shop}</span>
          </p>
        )}
        {onEdit === null ? null : (
          <button
            type="button"
            onClick={onEdit}
            className="flex cursor-pointer items-center gap-1 rounded-sm text-xs font-bold text-brand outline-none focus-ring hover:underline hover:underline-offset-3"
          >
            <EditIcon className="size-3" />
            {t('gift.edit')}
          </button>
        )}
      </div>
    </div>
  )
}

function readShopDomain(sourceUrl: string): string | null {
  if (!URL.canParse(sourceUrl)) return null
  return new URL(sourceUrl).hostname.replace(/^www\./, '')
}
