// Copied from Keimelion-Web src/components/ui/close-button/close-button.tsx, keep in sync.
'use client'

import * as React from 'react'
import { CloseIcon } from '@/components/icons'
import { Button } from '@/components/ui/button'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'

interface CloseButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  label: string | null
}

export const CloseButton = React.forwardRef<HTMLButtonElement, CloseButtonProps>(
  ({ label, className, ...props }, ref) => {
    const t = useTranslate()
    return (
      <Button
        ref={ref}
        variant="ghost"
        size="icon-sm"
        className={cn(
          'shrink-0 text-ink hover:bg-danger-soft hover:text-danger hover:shadow-[inset_0_0_0_1.5px_var(--danger)]',
          className,
        )}
        {...props}
      >
        <CloseIcon />
        <span className="sr-only">{label ?? t('common.dialog.close')}</span>
      </Button>
    )
  },
)
CloseButton.displayName = 'CloseButton'
