import { useId } from 'react'
import { Label } from '@/components/ui/label'
import {
  COMPACT_FIELD_CLASS_NAME,
  COMPACT_LABEL_CLASS_NAME,
  FIELD_ERROR_CLASS_NAME,
} from './field-sizes'

// The props a field gives its input: id, error wiring and the compact size.
export interface PopupInputProps {
  id: string
  className: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
}

interface PopupFieldProps {
  label: React.ReactNode
  // Shown under the input until an error replaces it
  hint: string | null
  error: React.ReactNode
  renderInput: (inputProps: PopupInputProps) => React.ReactNode
}

export function PopupField({
  label,
  hint,
  error,
  renderInput,
}: PopupFieldProps): React.JSX.Element {
  const inputId = useId()
  const noteId = useId()
  const hasError = error !== null && error !== undefined && error !== false
  const hasNote = hasError || hint !== null

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={inputId} className={COMPACT_LABEL_CLASS_NAME}>
        {label}
      </Label>
      {renderInput({
        id: inputId,
        className: COMPACT_FIELD_CLASS_NAME,
        'aria-invalid': hasError,
        'aria-describedby': hasNote ? noteId : undefined,
      })}
      {hasError ? (
        <p id={noteId} className={FIELD_ERROR_CLASS_NAME}>
          {error}
        </p>
      ) : null}
      {!hasError && hint !== null ? (
        <p id={noteId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
