import { useId, useState } from 'react'
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from '@/components/icons'
import { COMPACT_LABEL_CLASS_NAME } from '@/components/popup/field-sizes'
import { OccasionIcon } from '@/components/shared/occasion-icon'
import { Input } from '@/components/ui/input'
import type { ListOption } from '@/gifts/gift-results'
import { formatDay, formatGiftCount } from '@/lib/format'
import type { TranslateFn } from '@/lib/i18n/use-translate'
import { useTranslate } from '@/lib/i18n/use-translate'
import { OCCASION_PAPER_CLASS_NAMES, getOccasionPaper } from '@/lib/occasions/occasion-paper'
import { OCCASION_SHAPE_BY_PAPER } from '@/lib/occasions/occasion-shape'
import { cn } from '@/lib/utils'
import { WebAppPaths, buildWebAppUrl } from '@/lib/web-app'

interface ListPickerProps {
  lists: ListOption[]
  selectedList: ListOption
  lastUsedListId: string | null
  isOpen: boolean
  isDisabled: boolean
  onOpenChange: (isOpen: boolean) => void
  onSelect: (listId: string) => void
}

// The choices open under the field, in the flow: a floating panel would be cut by the popup window,
// which is only as high as its content.
export function ListPicker({
  lists,
  selectedList,
  lastUsedListId,
  isOpen,
  isDisabled,
  onOpenChange,
  onSelect,
}: ListPickerProps): React.JSX.Element {
  const t = useTranslate()
  const labelId = useId()
  const valueId = useId()
  const panelId = useId()
  return (
    <div
      className="flex flex-col gap-1"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !isOpen) return
        // Escape would close the whole popup
        event.preventDefault()
        onOpenChange(false)
      }}
    >
      <span id={labelId} className={cn(COMPACT_LABEL_CLASS_NAME, 'font-semibold')}>
        {t('gift.list_label')}
      </span>
      <button
        type="button"
        aria-labelledby={`${labelId} ${valueId}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        disabled={isDisabled}
        onClick={() => {
          onOpenChange(!isOpen)
        }}
        className={cn(
          'flex cursor-pointer items-center gap-2.5 rounded-[14px] bg-raised py-2 pr-3 pl-2 text-left outline-none focus-ring disabled:cursor-not-allowed',
          isOpen
            ? 'shadow-[inset_0_0_0_2px_var(--ink)]'
            : 'shadow-[inset_0_0_0_1.5px_var(--rule)] hover:shadow-[inset_0_0_0_1.5px_var(--rule-strong)]',
        )}
      >
        <ListSummary
          id={valueId}
          list={selectedList}
          isLastUsed={selectedList.id === lastUsedListId}
        />
        <ChevronDownIcon
          className={cn('size-3.5 text-muted-foreground', isOpen ? 'rotate-180' : '')}
        />
      </button>
      {isOpen ? (
        <ListChoices
          id={panelId}
          lists={lists}
          selectedListId={selectedList.id}
          lastUsedListId={lastUsedListId}
          onSelect={onSelect}
        />
      ) : null}
    </div>
  )
}

interface ListChoicesProps {
  id: string
  lists: ListOption[]
  selectedListId: string
  lastUsedListId: string | null
  onSelect: (listId: string) => void
}

function ListChoices({
  id,
  lists,
  selectedListId,
  lastUsedListId,
  onSelect,
}: ListChoicesProps): React.JSX.Element {
  const t = useTranslate()
  const [query, setQuery] = useState('')
  const matches = lists.filter((list) => normalizeText(list.title).includes(normalizeText(query)))
  return (
    <div id={id} className="mt-1 flex flex-col gap-0.5 rounded-2xl bg-raised p-2 shadow-card">
      <div className="relative mb-1">
        <SearchIcon className="pointer-events-none absolute top-3 left-3 size-3.5 text-muted-foreground" />
        <Input
          type="search"
          autoFocus
          aria-label={t('gift.list_search')}
          placeholder={t('gift.list_search')}
          value={query}
          onChange={(event) => {
            setQuery(event.currentTarget.value)
          }}
          // Enter would send the form around it
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.preventDefault()
          }}
          className="h-[38px] rounded-[10px] pl-9 text-small"
        />
      </div>
      {matches.length === 0 ? (
        <p role="status" className="p-2 text-small text-muted-foreground">
          {t('gift.list_no_match')}
        </p>
      ) : (
        <ul className="flex max-h-56 flex-col gap-0.5 overflow-y-auto">
          {matches.map((list) => (
            <li key={list.id}>
              <button
                type="button"
                aria-current={list.id === selectedListId}
                onClick={() => {
                  onSelect(list.id)
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl p-2 text-left outline-none focus-ring hover:bg-sunken aria-[current=true]:bg-sunken"
              >
                <ListSummary id={undefined} list={list} isLastUsed={list.id === lastUsedListId} />
                {list.id === selectedListId ? <CheckIcon className="size-4 text-brand" /> : null}
              </button>
            </li>
          ))}
        </ul>
      )}
      <a
        href={buildWebAppUrl(WebAppPaths.NEW_LIST)}
        target="_blank"
        rel="noreferrer"
        className="mt-1 flex items-center gap-2.5 rounded-xl p-2 text-sm font-bold text-brand outline-none focus-ring hover:bg-sunken"
      >
        <span className="flex size-7 shrink-0 items-center justify-center rounded-[9px] border-[1.5px] border-dashed border-brand">
          <PlusIcon className="size-3.5" />
        </span>
        {t('gift.new_list')}
        <span className="sr-only">({t('common.opens_in_new_tab')})</span>
      </a>
    </div>
  )
}

interface ListSummaryProps {
  id: string | undefined
  list: ListOption
  isLastUsed: boolean
}

function ListSummary({ id, list, isLastUsed }: ListSummaryProps): React.JSX.Element {
  const t = useTranslate()
  const paper = getOccasionPaper(list.occasionSlug)
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-[9px]',
          OCCASION_PAPER_CLASS_NAMES[paper].paper,
        )}
      >
        <OccasionIcon shape={OCCASION_SHAPE_BY_PAPER[paper]} className="size-4" />
      </span>
      <span id={id} className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm leading-5 font-bold">{list.title}</span>
        <span className="truncate text-[11px] leading-4 text-muted-foreground">
          {describeList(t, list, isLastUsed)}
        </span>
      </span>
    </>
  )
}

function describeList(t: TranslateFn, list: ListOption, isLastUsed: boolean): string {
  const details = [
    list.eventDate === null ? t('gift.list_no_date') : formatDay(list.eventDate),
    formatGiftCount(list.itemCount),
    ...(list.isOwned ? [] : [t('gift.list_shared')]),
    ...(isLastUsed ? [t('gift.list_last_used')] : []),
  ]
  return details.join(' · ')
}

// "fete" finds "Fête".
function normalizeText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
}
