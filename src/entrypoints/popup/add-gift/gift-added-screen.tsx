import { useState } from 'react'
import { ExternalIcon } from '@/components/icons'
import { AddedGiftCard } from '@/components/popup/added-gift-card'
import { GIFT_TIED_S } from '@/components/popup/added-gift-timing'
import { PopupAlert } from '@/components/popup/popup-alert'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Confetti } from '@/components/shared/confetti'
import { Button } from '@/components/ui/button'
import { requestRemoveGift, requestSetQuantity } from '@/gifts/gift-messages'
import type { ListOption } from '@/gifts/gift-results'
import type { TranslateFn } from '@/lib/i18n/use-translate'
import { useTranslate } from '@/lib/i18n/use-translate'
import { useTranslateRich } from '@/lib/i18n/use-translate-rich'
import { buildListPath, buildWebAppUrl } from '@/lib/web-app'

interface RaisedQuantity {
  from: number
  to: number
}

export interface SavedGift {
  listItemId: string
  list: ListOption
  // Set when the product was already in the list and its quantity was raised instead
  raisedQuantity: RaisedQuantity | null
}

interface GiftAddedScreenProps {
  name: string
  // The picture of the product, null without one
  imageUrl: string | null
  // Copies wanted in the list
  quantity: number
  savedGift: SavedGift
  onUndone: () => void
  onAddToAnotherList: () => void
}

export function GiftAddedScreen({
  name,
  imageUrl,
  quantity,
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

  return (
    <>
      <PopupBody className="relative items-center gap-1 pb-0.5 text-center">
        <AddedGiftCard list={list} imageUrl={imageUrl} quantity={quantity} />
        <div role="status" className="flex max-w-full flex-col items-center gap-1 pt-3.5">
          <p className="font-hand text-[26px] leading-[26px] font-semibold text-hand">
            {describeAddition(t, raisedQuantity)}
          </p>
          <h1 className="line-clamp-2 max-w-full text-[22px] leading-[26px] text-balance break-words">
            {name}
          </h1>
          {/* The card, which shows the list's name, is hidden from screen readers */}
          {raisedQuantity === null ? (
            <p className="sr-only">{t('gift.added_to', { list: list.title })}</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              {translateRich('gift.quantity_raised', {
                list: list.title,
                quantity: raisedQuantity.to,
                hidden: (chunks) => <span className="sr-only">{chunks}</span>,
              })}
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={isUndoing}
          onClick={() => void undo()}
          className="min-h-9 cursor-pointer rounded-sm px-3 text-small font-bold text-muted-foreground underline underline-offset-3 outline-none focus-ring hover:text-ink disabled:cursor-default disabled:no-underline"
        >
          {isUndoing ? t('gift.undoing') : describeUndo(t, raisedQuantity)}
        </button>
        {hasUndoFailed ? <PopupAlert>{t('gift.undo_failed')}</PopupAlert> : null}
        <Confetti startDelaySeconds={GIFT_TIED_S} />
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

function describeAddition(t: TranslateFn, raisedQuantity: RaisedQuantity | null): string {
  if (raisedQuantity === null) return t('gift.added_kicker')
  const count = raisedQuantity.to - raisedQuantity.from
  return count === 1 ? t('gift.raised_kicker_one') : t('gift.raised_kicker_other', { count })
}

function describeUndo(t: TranslateFn, raisedQuantity: RaisedQuantity | null): string {
  if (raisedQuantity === null) return t('gift.undo')
  return t('gift.undo_raise', { quantity: raisedQuantity.from })
}

function undoSavedGift({
  listItemId,
  raisedQuantity,
}: SavedGift): ReturnType<typeof requestRemoveGift> {
  if (raisedQuantity === null) return requestRemoveGift(listItemId)
  // The gift was there before: only its quantity goes back
  return requestSetQuantity(listItemId, raisedQuantity.from)
}
