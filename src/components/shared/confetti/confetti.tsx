// Copied from Keimelion-Web src/components/shared/confetti/confetti.tsx, keep in sync.
// Allowed difference: the popup does not ship the motion library, so the same movement is written in
// CSS (src/styles/confetti.css), with a start delay instead of onDone, and
// the piece count and the fall distance are the defaults.
import { cn } from '@/lib/utils'

interface ConfettiProps {
  startDelaySeconds?: number
}

interface ConfettiPiece {
  leftPercent: number
  colorClassName: string
  isRound: boolean
  delaySeconds: number
  durationSeconds: number
  swayPx: number
  spinDegrees: number
}

const PIECE_COUNT = 12
const PIECE_COLOR_CLASS_NAMES = [
  'bg-brand',
  'bg-gift-mustard',
  'bg-gift-sky',
  'bg-gift-mint',
  'bg-gift-lilac',
  'bg-gift-rose',
]
const LEFT_START_PERCENT = 5
const LEFT_STEP_PERCENT = 29
const DELAY_STEP_S = 0.07
const ROUND_PIECE_EVERY = 3
const FALL_DISTANCE_PX = 300
const FALL_ROTATION_DEGREES = 540
const SWAY_BASE_PX = 14
const SWAY_STEP_PX = 7
const SWAY_VARIANTS = 4
const SPIN_VARIANTS = 3
const SPIN_STEP_DEGREES = 180
const DURATION_VARIANTS = 5
const DURATION_STEP_S = 0.15
const FALL_DURATION_S = 2.4
const PERCENT = 100

const PIECES: readonly ConfettiPiece[] = Array.from({ length: PIECE_COUNT }, (_, position) => ({
  leftPercent: (LEFT_START_PERCENT + position * LEFT_STEP_PERCENT) % PERCENT,
  colorClassName: PIECE_COLOR_CLASS_NAMES[position % PIECE_COLOR_CLASS_NAMES.length] ?? 'bg-brand',
  isRound: position % ROUND_PIECE_EVERY === 0,
  delaySeconds: position * DELAY_STEP_S,
  durationSeconds: FALL_DURATION_S + ((position % DURATION_VARIANTS) - 2) * DURATION_STEP_S,
  swayPx:
    (SWAY_BASE_PX + (position % SWAY_VARIANTS) * SWAY_STEP_PX) * (position % 2 === 0 ? 1 : -1),
  spinDegrees:
    (FALL_ROTATION_DEGREES + (position % SPIN_VARIANTS) * SPIN_STEP_DEGREES) *
    (position % 2 === 0 ? 1 : -1),
}))

export function Confetti({ startDelaySeconds = 0 }: ConfettiProps): React.JSX.Element {
  return (
    <span
      aria-hidden="true"
      data-testid="confetti"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {PIECES.map((piece) => (
        <span
          key={piece.leftPercent}
          className="confetti-sway absolute -top-3"
          style={
            {
              left: `${String(piece.leftPercent)}%`,
              '--confetti-delay': `${String(startDelaySeconds + piece.delaySeconds)}s`,
              '--confetti-duration': `${String(piece.durationSeconds)}s`,
              '--confetti-sway': `${String(piece.swayPx)}px`,
              '--confetti-spin': `${String(piece.spinDegrees)}deg`,
              '--confetti-fall': `${String(FALL_DISTANCE_PX)}px`,
            } as React.CSSProperties
          }
        >
          <span
            className={cn(
              'confetti-piece block opacity-0',
              piece.colorClassName,
              piece.isRound ? 'size-[9px] rounded-pill' : 'h-3 w-2 rounded-[2px]',
            )}
          />
        </span>
      ))}
    </span>
  )
}
