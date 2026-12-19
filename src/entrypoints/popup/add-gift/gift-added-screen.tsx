import { useState } from 'react'
import { ExternalIcon } from '@/components/icons'
import { GiftTile } from '@/components/popup/gift-tile'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Button } from '@/components/ui/button'
import { requestRemoveGift, requestSetQuantity } from '@/gifts/gift-messages'
import type { ListOption } from '@/gifts/gift-results'
import { useTranslate } from '@/lib/i18n/use-translate'
import { useTranslateRich } from '@/lib/i18n/use-translate-rich'
import { buildListPath, buildWebAppUrl } from '@/lib/web-app'

export interface SavedGift {
  listItemId: string
  list: ListOption
  // Set when the product was already in the list and its quantity was raised instead
  raisedQuantity: { from: number; to: number } | null
}

interface GiftAddedScreenProps {
  name: string
  savedGift: SavedGift
  onUndone: () => void
  onAddToAnotherList: () => void
}

export function GiftAddedScreen({
  name,
  savedGift,
  onUndone,
  onAddToAnotherList,
}: GiftAddedScreenProps): React.JSX.Element {
  const t = useTranslate()
  const translateRich = useTranslateRich()
  const [isUndoing, setIsUndoing] = useState(false)
  const [hasUndoFailed, setHasUndoFailed] = useState(false)
  const { list, raisedQuantity } = savedGift

  async function undo(): Promise<void> {
    setIsUndoing(true)
    setHasUndoFailed(false)
    const result = await undoSavedGift(savedGift)
    if (result.isSuccess) {
      onUndone()
      return
    }
    setHasUndoFailed(true)
    setIsUndoing(false)
  }

  const strong = (chunks: React.ReactNode[]): React.ReactNode => (
    <strong className="text-ink">{chunks}</strong>
  )
  return (
    <>
      <PopupBody className="items-center gap-1.5 pt-10 text-center">
        <GiftTile className="size-26 rounded-[22px]" />
        <div role="status" className="flex max-w-full flex-col items-center gap-1.5">
          <p className="mt-2.5 font-hand text-[26px] leading-6 text-hand">
            {t('gift.added_kicker')}
          </p>
          <h1 className="line-clamp-2 max-w-full text-[22px] leading-[26px] break-words">{name}</h1>
          <p className="max-w-full text-sm break-words text-muted-foreground">
            {raisedQuantity === null
              ? translateRich('gift.added_to', { list: list.title, strong })
              : translateRich('gift.quantity_raised', {
                  list: list.title,
                  quantity: raisedQuantity.to,
                  strong,
                })}
          </p>
        </div>
        <button
          type="button"
          disabled={isUndoing}
          onClick={() => void undo()}
          className="my-2 cursor-pointer rounded-sm text-small font-bold text-muted-foreground underline underline-offset-3 outline-none focus-ring hover:text-ink"
        >
          {isUndoing ? t('gift.undoing') : t('gift.undo')}
        </button>
        {hasUndoFailed ? <PopupAlert>{t('gift.undo_failed')}</PopupAlert> : null}
      </PopupBody>
      <PopupFooter>
        <Button asChild className="w-full">
          <a href={buildWebAppUrl(buildListPath(list.id))} target="_blank" rel="noreferrer">
            {t('gift.open_list')}
            <ExternalIcon className="size-3.5" />
            <span className="sr-only">({t('common.opens_in_new_tab')})</span>
          </a>
        </Button>
        <Button
          variant="ghost"
          className="w-full"
          disabled={isUndoing}
          onClick={onAddToAnotherList}
        >
          {t('gift.add_to_another')}
        </Button>
      </PopupFooter>
    </>
  )
}

function undoSavedGift({
  listItemId,
  raisedQuantity,
}: SavedGift): ReturnType<typeof requestRemoveGift> {
  if (raisedQuantity === null) return requestRemoveGift(listItemId)
  // The gift was there before: only its quantity goes back
  return requestSetQuantity(listItemId, raisedQuantity.from)
}
