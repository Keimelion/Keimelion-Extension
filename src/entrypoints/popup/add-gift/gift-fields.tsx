import { supportedCurrencyEnum } from '@keimelion/sdk/schemas'
import { ChevronDownIcon } from '@/components/icons'
import { PopupField } from '@/components/popup/popup-field'
import { FIELD_CONTROL_CLASS_NAME } from '@/components/ui/field-styles'
import { Input } from '@/components/ui/input'
import { formatCurrencySymbol } from '@/lib/format'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'
import { GiftImage } from './gift-image'
import { PhotoTile } from './photo-tile'
import type { GiftErrors, GiftValues } from './gift-values'

interface GiftFieldsProps {
  values: GiftValues
  errors: GiftErrors
  onChange: (change: Partial<GiftValues>) => void
  onPhotoProblem: (error: MessageId) => void
}

export function GiftFields({
  values,
  errors,
  onChange,
  onPhotoProblem,
}: GiftFieldsProps): React.JSX.Element {
  const t = useTranslate()
  const shownImage = values.photo ?? values.imageUrl
  const describe = (error: MessageId | null): string | null => (error === null ? null : t(error))
  return (
    <>
      <div className="flex items-start gap-3">
        <div className="flex flex-col items-center gap-1">
          {shownImage === null ? (
            <PhotoTile
              error={describe(errors.photo)}
              onPick={(photo) => {
                onChange({ photo })
              }}
              onProblem={onPhotoProblem}
            />
          ) : (
            <GiftImage url={shownImage} />
          )}
          {shownImage === null ? null : (
            <button
              type="button"
              className="max-w-24 cursor-pointer rounded-sm text-xs font-semibold text-muted-foreground outline-none focus-ring hover:underline"
              onClick={() => {
                onChange({ imageUrl: null, photo: null })
              }}
            >
              {t('gift.remove_image')}
            </button>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <PopupField
            label={`${t('gift.name_label')} *`}
            hint={null}
            error={describe(errors.name)}
            renderInput={(inputProps) => (
              <Input
                {...inputProps}
                required
                autoFocus
                value={values.name}
                placeholder={t('gift.name_placeholder')}
                onChange={(event) => {
                  onChange({ name: event.currentTarget.value })
                }}
              />
            )}
          />
          <div className="grid grid-cols-[minmax(0,1fr)_76px] items-start gap-2">
            <PopupField
              label={t('gift.price_label')}
              hint={null}
              error={describe(errors.price)}
              renderInput={(inputProps) => (
                <Input
                  {...inputProps}
                  className={cn(inputProps.className, 'font-mono')}
                  inputMode="decimal"
                  value={values.price}
                  onChange={(event) => {
                    onChange({ price: event.currentTarget.value })
                  }}
                />
              )}
            />
            <PopupField
              label={t('gift.currency_label')}
              hint={null}
              error={null}
              renderInput={(inputProps) => (
                <div className="relative">
                  <select
                    {...inputProps}
                    className={cn(
                      FIELD_CONTROL_CLASS_NAME,
                      inputProps.className,
                      'cursor-pointer appearance-none pr-7 pl-3',
                    )}
                    value={values.currency}
                    onChange={(event) => {
                      onChange({ currency: event.currentTarget.value })
                    }}
                  >
                    {supportedCurrencyEnum.options.map((currency) => (
                      <option key={currency} value={currency} aria-label={currency}>
                        {formatCurrencySymbol(currency)}
                      </option>
                    ))}
                  </select>
                  <ChevronDownIcon className="pointer-events-none absolute top-[15px] right-2.5 size-3 text-muted-foreground" />
                </div>
              )}
            />
          </div>
        </div>
      </div>
      <PopupField
        label={t('gift.link_label')}
        hint={null}
        error={describe(errors.sourceUrl)}
        renderInput={(inputProps) => (
          <Input
            {...inputProps}
            className={cn(inputProps.className, 'font-mono text-xs')}
            type="url"
            value={values.sourceUrl}
            onChange={(event) => {
              onChange({ sourceUrl: event.currentTarget.value })
            }}
          />
        )}
      />
    </>
  )
}
