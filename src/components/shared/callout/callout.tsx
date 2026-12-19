// Copied from Keimelion-Web src/components/shared/callout/callout.tsx, keep in sync.
'use client'

import { useId } from 'react'
import { BowIcon } from '@/components/icons'
import type { LineIconProps } from '@/components/icons'
import { CloseButton } from '@/components/ui/close-button'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'
import { CalloutTones } from './callout-tones'
import type { CalloutTone } from './callout-tones'

const TONE_CLASS_NAMES: Readonly<Record<CalloutTone, string>> = {
  [CalloutTones.INFO]: 'bg-sunken text-ink',
  [CalloutTones.BRAND]: 'bg-paper-rose text-ink',
  [CalloutTones.WARNING]: 'bg-raised text-ink shadow-[inset_0_0_0_1.5px_var(--warning)]',
  [CalloutTones.SUMMARY]: 'bg-paper-lilac text-ink',
}

const ICON_CLASS_NAMES: Readonly<Record<CalloutTone, string>> = {
  [CalloutTones.INFO]: 'text-muted-foreground',
  [CalloutTones.BRAND]: 'text-brand',
  [CalloutTones.WARNING]: 'text-warning',
  [CalloutTones.SUMMARY]: 'text-brand',
}

const BODY_CLASS_NAMES: Readonly<Record<CalloutTone, string>> = {
  [CalloutTones.INFO]: 'text-small',
  [CalloutTones.BRAND]: 'text-small',
  [CalloutTones.WARNING]: 'text-small',
  [CalloutTones.SUMMARY]: 'text-[15px] leading-[22px] font-semibold',
}

const BOW_TONES: ReadonlySet<CalloutTone> = new Set([CalloutTones.BRAND, CalloutTones.SUMMARY])

interface CalloutProps {
  tone: CalloutTone
  title: string | null
  kicker: string | null
  icon: React.ComponentType<LineIconProps> | null
  action: React.ReactNode
  onDismiss: (() => void) | null
  children: React.ReactNode
}

export function Callout({
  tone,
  title,
  kicker,
  icon: Icon,
  action,
  onDismiss,
  children,
}: CalloutProps): React.JSX.Element {
  const t = useTranslate()
  const kickerId = useId()
  const hasBow = BOW_TONES.has(tone)
  return (
    <aside
      aria-label={title ?? undefined}
      aria-labelledby={title === null && kicker !== null ? kickerId : undefined}
      className={cn(
        'relative flex min-w-0 gap-3 rounded-card p-4 pr-12',
        TONE_CLASS_NAMES[tone],
        onDismiss === null && 'pr-4',
      )}
    >
      {hasBow ? <BowIcon className={cn('mt-0.5 size-6', ICON_CLASS_NAMES[tone])} /> : null}
      {!hasBow && Icon !== null ? (
        <Icon className={cn('mt-0.5 size-5', ICON_CLASS_NAMES[tone])} />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {kicker === null ? null : (
          <p
            id={kickerId}
            className="font-hand text-[22px] leading-none font-semibold text-hand-on-paper"
          >
            {kicker}
          </p>
        )}
        {title === null ? null : <p className="font-bold">{title}</p>}
        <div className={BODY_CLASS_NAMES[tone]}>{children}</div>
        {action}
      </div>
      {onDismiss === null ? null : (
        <CloseButton
          label={t('common.callout.dismiss')}
          className="absolute top-2.5 right-2.5"
          onClick={onDismiss}
        />
      )}
    </aside>
  )
}
