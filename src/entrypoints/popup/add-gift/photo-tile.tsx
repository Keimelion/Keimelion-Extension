import { useId, useRef, useState } from 'react'
import { PlusIcon } from '@/components/icons'
import { PHOTO_MIME_TYPES, checkPhotoFile, readPhotoAsDataUrl } from '@/gifts/gift-photo'
import type { MessageId } from '@/lib/i18n/messages'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'
import { describePhotoProblem } from './gift-values'

const PHOTO_ACCEPT = PHOTO_MIME_TYPES.join(',')

// Firefox closes its popup as soon as a file dialog opens (bug 1292701): there, a photo is only
// dropped or pasted. Both work in Chrome too, besides the file dialog.
const CAN_OPEN_FILE_DIALOG = import.meta.env.BROWSER !== 'firefox'

const TILE_CLASS_NAME =
  'flex size-24 flex-col items-center justify-center gap-1 rounded-[14px] border-2 border-dashed border-rule-strong px-2 text-center text-xs font-semibold text-muted-foreground transition-press outline-none focus-ring aria-invalid:border-danger'

interface PhotoTileProps {
  error: string | null
  onPick: (photo: string) => void
  onProblem: (error: MessageId) => void
}

export function PhotoTile({ error, onPick, onProblem }: PhotoTileProps): React.JSX.Element {
  const t = useTranslate()
  const inputRef = useRef<HTMLInputElement>(null)
  const errorId = useId()
  const [isDragOver, setIsDragOver] = useState(false)

  async function pick(file: File): Promise<void> {
    const problem = checkPhotoFile(file)
    if (problem !== null) {
      onProblem(describePhotoProblem(problem))
      return
    }
    const photo = await readPhotoAsDataUrl(file)
    if (photo === null) {
      onProblem('gift.photo_unreadable')
      return
    }
    onPick(photo)
  }

  const tileProps = {
    'aria-invalid': error !== null,
    'aria-describedby': error === null ? undefined : errorId,
    className: cn(TILE_CLASS_NAME, isDragOver && 'border-brand bg-sunken'),
    onDragOver: (event: React.DragEvent) => {
      event.preventDefault()
      setIsDragOver(true)
    },
    onDragLeave: () => {
      setIsDragOver(false)
    },
    onDrop: (event: React.DragEvent) => {
      event.preventDefault()
      setIsDragOver(false)
      const file = event.dataTransfer.files[0]
      if (file !== undefined) void pick(file)
    },
    onPaste: (event: React.ClipboardEvent) => {
      const file = event.clipboardData.files[0]
      if (file === undefined) return
      event.preventDefault()
      void pick(file)
    },
  }

  return (
    <div className="flex w-24 flex-col gap-1">
      {CAN_OPEN_FILE_DIALOG ? (
        <button
          type="button"
          {...tileProps}
          className={cn(tileProps.className, 'cursor-pointer hover:bg-sunken')}
          onClick={() => inputRef.current?.click()}
        >
          <PlusIcon className="size-4" />
          <span aria-hidden="true">{t('gift.photo_add')}</span>
          <span className="sr-only">{t('gift.photo_add_label')}</span>
        </button>
      ) : (
        // Focusable, so a photo can be pasted from the keyboard
        <div tabIndex={0} role="group" aria-label={t('gift.photo_add_label')} {...tileProps}>
          <PlusIcon className="size-4" />
          {t('gift.photo_drop')}
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept={PHOTO_ACCEPT}
        hidden
        tabIndex={-1}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          event.currentTarget.value = ''
          if (file !== undefined) void pick(file)
        }}
      />
      {error === null ? null : (
        <p id={errorId} className="text-xs font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
