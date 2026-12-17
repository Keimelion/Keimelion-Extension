import { useId } from 'react'
import { COMPACT_LABEL_CLASS_NAME, FIELD_ERROR_CLASS_NAME } from '@/components/popup/field-sizes'
import { OccasionIcon } from '@/components/shared/occasion-icon'
import type { OccasionOption } from '@/gifts/gift-results'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import {
  OCCASION_PAPER_CLASS_NAMES,
  OccasionSlugs,
  getOccasionPaper,
} from '@/lib/occasions/occasion-paper'
import { OCCASION_SHAPE_BY_PAPER } from '@/lib/occasions/occasion-shape'
import { cn } from '@/lib/utils'

// The API gives its labels in English only.
const OCCASION_LABEL_IDS: ReadonlyMap<string, MessageId> = new Map<string, MessageId>([
  [OccasionSlugs.WEDDING, 'occasion.wedding'],
  [OccasionSlugs.BIRTH, 'occasion.birth'],
  [OccasionSlugs.FIRST_HOME, 'occasion.first_home'],
  [OccasionSlugs.BIRTHDAY, 'occasion.birthday'],
  [OccasionSlugs.OTHER, 'occasion.other'],
])

interface OccasionChipsProps {
  occasions: OccasionOption[]
  selectedId: string | null
  error: string | null
  onSelect: (occasionId: string) => void
}

export function OccasionChips({
  occasions,
  selectedId,
  error,
  onSelect,
}: OccasionChipsProps): React.JSX.Element {
  const t = useTranslate()
  const groupName = useId()
  const errorId = useId()
  return (
    <fieldset
      aria-describedby={error === null ? undefined : errorId}
      className="flex min-w-0 flex-col gap-1.5"
    >
      <legend className={cn(COMPACT_LABEL_CLASS_NAME, 'mb-1.5 font-semibold')}>
        {t('new_list.occasion_label')}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {occasions.map((occasion) => {
          const paper = getOccasionPaper(occasion.slug)
          const labelId = OCCASION_LABEL_IDS.get(occasion.slug)
          return (
            <label
              key={occasion.id}
              className={cn(
                'relative flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-small font-semibold has-checked:shadow-[inset_0_0_0_2px_var(--ink)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink has-disabled:cursor-not-allowed',
                OCCASION_PAPER_CLASS_NAMES[paper].paper,
              )}
            >
              <input
                type="radio"
                name={groupName}
                value={occasion.id}
                checked={occasion.id === selectedId}
                onChange={() => {
                  onSelect(occasion.id)
                }}
                className="sr-only"
              />
              <OccasionIcon shape={OCCASION_SHAPE_BY_PAPER[paper]} className="size-3.5" />
              {labelId === undefined ? occasion.label : t(labelId)}
            </label>
          )
        })}
      </div>
      {error === null ? null : (
        <p id={errorId} className={FIELD_ERROR_CLASS_NAME}>
          {error}
        </p>
      )}
    </fieldset>
  )
}
