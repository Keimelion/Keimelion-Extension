import { useRef, useState } from 'react'
import {
  MAX_LIST_EVENT_DATE,
  MAX_LIST_TITLE_LENGTH,
  MIN_LIST_EVENT_DATE,
} from '@keimelion/sdk/schemas'
import type { ListsCreateRequestParsed } from '@keimelion/sdk/schemas'
import { ChevronLeftIcon } from '@/components/icons'
import { PopupField } from '@/components/popup/popup-field'
import { PopupBody, PopupFooter } from '@/components/popup/popup-shell'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { GiftFailure, OccasionOption } from '@/gifts/gift-results'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'
import { FormAlertMessage } from './form-alert'
import {
  EMPTY_NEW_LIST,
  NO_NEW_LIST_ERRORS,
  buildNewListRequest,
  describeRejectedListFields,
  hasNewListErrors,
} from './new-list-values'
import type { NewListValues } from './new-list-values'
import { OccasionChips } from './occasion-chips'

interface NewListScreenProps {
  // Empty when they could not be loaded: the list is then created without one
  occasions: OccasionOption[]
  // False when the gift still has to be checked: the list is created alone
  isGiftAdded: boolean
  onBack: () => void
  // Resolves null once the list is created
  onCreate: (list: ListsCreateRequestParsed) => Promise<GiftFailure | null>
}

export function NewListScreen({
  occasions,
  isGiftAdded,
  onBack,
  onCreate,
}: NewListScreenProps): React.JSX.Element {
  const t = useTranslate()
  const dateInputRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState(EMPTY_NEW_LIST)
  const [errors, setErrors] = useState(NO_NEW_LIST_ERRORS)
  const [errorCode, setErrorCode] = useState<string | null>(null)
  const [isSending, setIsSending] = useState(false)

  const describe = (error: MessageId | null): string | null => (error === null ? null : t(error))

  function change(nextValues: Partial<NewListValues>): void {
    setValues((current) => ({ ...current, ...nextValues }))
    setErrors(NO_NEW_LIST_ERRORS)
    setErrorCode(null)
  }

  async function create(): Promise<void> {
    // A half-typed date reads as empty: it would be dropped without a word
    if (dateInputRef.current?.validity.badInput === true) {
      setErrors({ ...NO_NEW_LIST_ERRORS, eventDate: 'new_list.date_invalid' })
      return
    }
    const request = buildNewListRequest(values)
    if (!request.isValid) {
      setErrors(request.errors)
      return
    }
    setIsSending(true)
    setErrors(NO_NEW_LIST_ERRORS)
    setErrorCode(null)
    const failure = await onCreate(request.list)
    setIsSending(false)
    if (failure === null) return
    const rejected = describeRejectedListFields(failure.rejectedFields)
    if (hasNewListErrors(rejected)) {
      setErrors(rejected)
      return
    }
    setErrorCode(failure.errorCode)
  }

  return (
    <form
      noValidate
      className="contents"
      onSubmit={(event) => {
        event.preventDefault()
        if (!isSending) void create()
      }}
    >
      <PopupBody>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={t('new_list.back')}
            disabled={isSending}
            onClick={onBack}
            className="-ml-1.5 flex size-7 cursor-pointer items-center justify-center rounded-full outline-none focus-ring hover:bg-sunken disabled:cursor-not-allowed"
          >
            <ChevronLeftIcon className="size-4" />
          </button>
          <h1 className="font-sans text-sm leading-5 font-bold tracking-normal">
            {t('gift.new_list')}
          </h1>
        </div>
        <p className="text-small text-muted-foreground">{t('new_list.hint')}</p>
        <fieldset
          disabled={isSending}
          className={cn('flex min-w-0 flex-col gap-3.5', isSending ? 'opacity-50' : '')}
        >
          <PopupField
            label={`${t('new_list.name_label')} *`}
            hint={null}
            error={describe(errors.title)}
            renderInput={(inputProps) => (
              <Input
                {...inputProps}
                required
                autoFocus
                maxLength={MAX_LIST_TITLE_LENGTH}
                value={values.title}
                onChange={(event) => {
                  change({ title: event.currentTarget.value })
                }}
              />
            )}
          />
          {occasions.length === 0 ? null : (
            <OccasionChips
              occasions={occasions}
              selectedId={values.occasionTypeId}
              error={describe(errors.occasion)}
              onSelect={(occasionTypeId) => {
                change({ occasionTypeId })
              }}
            />
          )}
          <PopupField
            label={t('new_list.date_label')}
            hint={null}
            error={describe(errors.eventDate)}
            renderInput={(inputProps) => (
              <Input
                {...inputProps}
                ref={dateInputRef}
                type="date"
                min={MIN_LIST_EVENT_DATE}
                max={MAX_LIST_EVENT_DATE}
                value={values.eventDate}
                onChange={(event) => {
                  change({ eventDate: event.currentTarget.value })
                }}
              />
            )}
          />
        </fieldset>
        {errorCode === null ? null : (
          <FormAlertMessage alert={{ lostListTitle: null, errorCode }} />
        )}
      </PopupBody>
      <PopupFooter>
        <Button type="submit" isLoading={isSending} className="w-full">
          {t(describeSubmit(isSending, isGiftAdded))}
        </Button>
      </PopupFooter>
    </form>
  )
}

function describeSubmit(isSending: boolean, isGiftAdded: boolean): MessageId {
  if (isSending) return 'new_list.submitting'
  return isGiftAdded ? 'new_list.submit_with_gift' : 'new_list.submit'
}
