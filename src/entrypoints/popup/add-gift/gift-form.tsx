import { useState } from 'react'
import { ErrorCode } from '@keimelion/sdk/enums'
import { MAX_CREATOR_NOTE_LENGTH, MAX_QUANTITY_DESIRED } from '@keimelion/sdk/schemas'
import type { ListsCreateRequestParsed } from '@keimelion/sdk/schemas'
import { BookmarkIcon, BowIcon, EditIcon } from '@/components/icons'
import { COMPACT_FIELD_CLASS_NAME } from '@/components/popup/field-sizes'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { WebAppLink } from '@/components/popup/web-app-link'
import { Callout, CalloutTones } from '@/components/shared/callout'
import { Stepper } from '@/components/shared/stepper'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { requestAddGift, requestCreateList, requestSetQuantity } from '@/gifts/gift-messages'
import type { ExistingListItem, GiftFailure, ListOption, ListOptions } from '@/gifts/gift-results'
import { useTranslate } from '@/lib/i18n/use-translate'
import { useTranslateRich } from '@/lib/i18n/use-translate-rich'
import { cn } from '@/lib/utils'
import { buildListPath } from '@/lib/web-app'
import type { ProductDraft } from '@/product/product-draft'
import { FormAlertMessage, isOffline } from './form-alert'
import type { FormAlert } from './form-alert'
import { GiftAddedScreen } from './gift-added-screen'
import type { SavedGift } from './gift-added-screen'
import { GiftFields } from './gift-fields'
import { GiftPreview } from './gift-preview'
import {
  NO_GIFT_ERRORS,
  buildGiftRequest,
  describePhotoFailure,
  describeRejectedFields,
  hasGiftErrors,
  isCompleteProduct,
  toGiftValues,
} from './gift-values'
import type { GiftValues } from './gift-values'
import { ListPicker } from './list-picker'
import { NewListScreen } from './new-list-screen'
import { NoListScreen } from './no-list-screen'

interface GiftFormProps {
  // null for a gift typed by hand
  draft: ProductDraft | null
  options: ListOptions
  onSessionLost: () => Promise<void>
}

export function GiftForm({ draft, options, onSessionLost }: GiftFormProps): React.JSX.Element {
  const t = useTranslate()
  const translateRich = useTranslateRich()
  const isComplete = draft !== null && isCompleteProduct(draft)

  const [values, setValues] = useState(() => toGiftValues(draft))
  const [errors, setErrors] = useState(NO_GIFT_ERRORS)
  const [isEditing, setIsEditing] = useState(!isComplete)
  const [lists, setLists] = useState(options.lists)
  const [listId, setListId] = useState(options.lastUsedListId)
  const [lastUsedListId, setLastUsedListId] = useState(options.lastUsedListId)
  const [isPickerOpen, setIsPickerOpen] = useState(false)
  const [isNewListOpen, setIsNewListOpen] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [alert, setAlert] = useState<FormAlert | null>(null)
  const [existingItem, setExistingItem] = useState<ExistingListItem | null>(null)
  const [savedGift, setSavedGift] = useState<SavedGift | null>(null)

  const selectedList = lists.find((list) => list.id === listId) ?? lists[0]

  if (isNewListOpen) {
    // Without a list, the form was not shown yet: what was read badly is checked there first
    const isGiftChecked = isComplete || selectedList !== undefined
    const isGiftReady = isGiftChecked && buildGiftRequest(values).isValid
    return (
      <NewListScreen
        occasions={options.occasions}
        isGiftAdded={isGiftReady}
        onBack={() => {
          setIsNewListOpen(false)
        }}
        onCreate={(list) => createList(list, isGiftReady)}
      />
    )
  }
  if (selectedList === undefined) return <NoListScreen values={values} onCreateList={openNewList} />

  function change(nextValues: Partial<GiftValues>): void {
    setValues((current) => ({ ...current, ...nextValues }))
    setErrors(NO_GIFT_ERRORS)
    setAlert(null)
    setExistingItem(null)
  }

  function selectList(nextListId: string): void {
    setListId(nextListId)
    setIsPickerOpen(false)
    setAlert(null)
    setExistingItem(null)
  }

  function openNewList(): void {
    setIsPickerOpen(false)
    setIsNewListOpen(true)
  }

  // Once created, the list is selected whatever happens next: a failed add is retried in the form.
  async function createList(
    input: ListsCreateRequestParsed,
    isGiftReady: boolean,
  ): Promise<GiftFailure | null> {
    const result = await requestCreateList(input)
    if (!result.isSuccess) {
      if (result.failure.errorCode === ErrorCode.UNAUTHORIZED) void onSessionLost()
      return result.failure
    }
    const list = result.data
    setLists((current) => [list, ...current])
    selectList(list.id)
    setIsNewListOpen(false)
    if (isGiftReady) void add(list)
    return null
  }

  async function add(list: ListOption): Promise<void> {
    const request = buildGiftRequest(values)
    if (!request.isValid) {
      setErrors(request.errors)
      setIsEditing(true)
      return
    }
    startSending()
    const result = await requestAddGift(list.id, request.product, values.photo)
    setIsSending(false)
    if (!result.isSuccess) {
      handleFailure(list, result.failure)
      return
    }
    finish({ listItemId: result.data.listItemId, list, raisedQuantity: null })
  }

  async function raiseQuantity(
    list: ListOption,
    item: ExistingListItem,
    quantity: number,
  ): Promise<void> {
    startSending()
    const result = await requestSetQuantity(item.listItemId, quantity)
    setIsSending(false)
    if (!result.isSuccess) {
      handleFailure(list, result.failure)
      return
    }
    const raisedQuantity = { from: item.quantityDesired, to: quantity }
    finish({ listItemId: item.listItemId, list, raisedQuantity })
  }

  function startSending(): void {
    setIsSending(true)
    setIsPickerOpen(false)
    setErrors(NO_GIFT_ERRORS)
    setAlert(null)
  }

  function finish(nextSavedGift: SavedGift): void {
    setExistingItem(null)
    setLastUsedListId(nextSavedGift.list.id)
    setListId(nextSavedGift.list.id)
    setSavedGift(nextSavedGift)
  }

  function handleFailure(list: ListOption, failure: GiftFailure): void {
    const { errorCode } = failure
    if (errorCode === ErrorCode.UNAUTHORIZED) {
      void onSessionLost()
      return
    }
    if (failure.existingItem !== null) {
      setExistingItem(failure.existingItem)
      return
    }
    if (errorCode === ErrorCode.FORBIDDEN || errorCode === ErrorCode.NOT_FOUND) {
      setExistingItem(null)
      setLists((current) => current.filter(({ id }) => id !== list.id))
      setAlert({ lostListTitle: list.title, errorCode })
      return
    }
    const photoError = describePhotoFailure(errorCode)
    if (photoError !== null) {
      // The tile, and its message, come back in place of the refused photo
      setValues((current) => ({ ...current, photo: null }))
      setErrors({ ...NO_GIFT_ERRORS, photo: photoError })
      setIsEditing(true)
      return
    }
    const rejected = describeRejectedFields(failure.rejectedFields)
    if (hasGiftErrors(rejected)) {
      setErrors(rejected)
      setIsEditing(true)
      return
    }
    setAlert({ lostListTitle: null, errorCode })
  }

  if (savedGift !== null) {
    return (
      <GiftAddedScreen
        name={values.name}
        imageUrl={values.photo ?? values.imageUrl}
        quantity={savedGift.raisedQuantity?.to ?? values.quantity}
        savedGift={savedGift}
        onUndone={() => {
          setSavedGift(null)
        }}
        onAddToAnotherList={() => {
          setSavedGift(null)
          setIsPickerOpen(true)
        }}
      />
    )
  }

  const raisedQuantity =
    existingItem === null
      ? null
      : Math.min(existingItem.quantityDesired + values.quantity, MAX_QUANTITY_DESIRED)
  const canRaiseQuantity =
    existingItem !== null &&
    raisedQuantity !== null &&
    raisedQuantity > existingItem.quantityDesired

  function handleSubmit(event: React.SyntheticEvent<HTMLFormElement>): void {
    event.preventDefault()
    if (isSending || selectedList === undefined) return
    if (existingItem === null || raisedQuantity === null) {
      void add(selectedList)
      return
    }
    if (canRaiseQuantity) void raiseQuantity(selectedList, existingItem, raisedQuantity)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="contents">
      <PopupBody>
        <fieldset
          disabled={isSending}
          className={cn('flex min-w-0 flex-col gap-3.5', isSending ? 'opacity-50' : '')}
        >
          {isComplete ? null : (
            <Callout
              tone={CalloutTones.INFO}
              title={null}
              kicker={null}
              icon={EditIcon}
              action={null}
              onDismiss={null}
            >
              {translateRich('gift.manual_notice', {
                strong: (chunks) => <strong>{chunks}</strong>,
              })}
            </Callout>
          )}
          {isEditing ? (
            <GiftFields
              values={values}
              errors={errors}
              onChange={change}
              onPhotoProblem={(photoError) => {
                setErrors({ ...NO_GIFT_ERRORS, photo: photoError })
              }}
            />
          ) : (
            <GiftPreview
              values={values}
              onEdit={() => {
                setIsEditing(true)
              }}
            />
          )}
          {existingItem === null ? null : (
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[14px] bg-paper-mustard/30 p-3 text-small"
            >
              <BookmarkIcon className="mt-px size-4" />
              <p className="min-w-0 break-words">
                {translateRich(canRaiseQuantity ? 'gift.already_in_list' : 'gift.already_at_max', {
                  list: selectedList.title,
                  strong: (chunks) => <strong>{chunks}</strong>,
                })}
              </p>
            </div>
          )}
          <ListPicker
            lists={lists}
            selectedList={selectedList}
            lastUsedListId={lastUsedListId}
            isOpen={isPickerOpen}
            isDisabled={isSending}
            onOpenChange={setIsPickerOpen}
            onSelect={selectList}
            onCreateList={openNewList}
          />
          {existingItem === null ? (
            <NoteAndQuantity
              values={values}
              isNoteInvalid={errors.note !== null}
              onChange={change}
            />
          ) : null}
        </fieldset>
        {alert === null ? null : <FormAlertMessage alert={alert} />}
      </PopupBody>
      <PopupFooter>
        {existingItem === null ? (
          <Button type="submit" isLoading={isSending} className="w-full min-w-0">
            {isSending ? null : <BowIcon />}
            <span className="min-w-0 truncate">{describeSubmit(isSending, alert)}</span>
          </Button>
        ) : (
          <>
            <Button
              type="submit"
              isLoading={isSending}
              disabled={!canRaiseQuantity}
              className="w-full"
            >
              {t('gift.raise_quantity', {
                quantity: raisedQuantity ?? existingItem.quantityDesired,
              })}
            </Button>
            <div className="flex items-center justify-between text-small">
              <button
                type="button"
                className="cursor-pointer rounded-sm font-bold text-muted-foreground outline-none focus-ring hover:text-ink"
                onClick={() => {
                  setIsPickerOpen(true)
                }}
              >
                {t('gift.choose_another')}
              </button>
              <WebAppLink path={buildListPath(selectedList.id)} hasExternalIcon>
                {t('gift.see_in_list')}
              </WebAppLink>
            </div>
          </>
        )}
      </PopupFooter>
    </form>
  )

  function describeSubmit(isBusy: boolean, currentAlert: FormAlert | null): string {
    if (isBusy) return t('gift.submitting')
    if (currentAlert !== null && isOffline(currentAlert.errorCode)) return t('popup.retry')
    return t('gift.submit', { list: selectedList?.title ?? '' })
  }
}

interface NoteAndQuantityProps {
  values: GiftValues
  isNoteInvalid: boolean
  onChange: (change: Partial<GiftValues>) => void
}

function NoteAndQuantity({
  values,
  isNoteInvalid,
  onChange,
}: NoteAndQuantityProps): React.JSX.Element {
  const t = useTranslate()
  return (
    <>
      <Input
        aria-label={t('gift.note_label')}
        aria-invalid={isNoteInvalid}
        maxLength={MAX_CREATOR_NOTE_LENGTH}
        placeholder={t('gift.note_placeholder')}
        value={values.note}
        onChange={(event) => {
          onChange({ note: event.currentTarget.value })
        }}
        className={cn(COMPACT_FIELD_CLASS_NAME, 'font-hand text-[19px] text-hand')}
      />
      <div className="flex items-center justify-between">
        <span aria-hidden="true" className="text-small font-semibold">
          {t('gift.quantity_label')}
        </span>
        <Stepper
          label={t('gift.quantity_label')}
          value={values.quantity}
          min={1}
          max={MAX_QUANTITY_DESIRED}
          onValueChange={(quantity) => {
            onChange({ quantity })
          }}
        />
      </div>
    </>
  )
}
