// Copied from Keimelion-Web src/components/shared/tying-bow/ (tying-bow.tsx, tying-bow-glyph.tsx),
// keep in sync. Allowed difference: the popup does not ship the motion library, so the same movement
// is written in CSS (src/styles/tying-bow.css), with a start delay instead of onDone.
import { BowGeometry } from '@/components/icons'
import { TieTiming } from './tie-timing'

interface TyingBowProps {
  delaySeconds?: number
  className?: string | undefined
}

export function TyingBow({ delaySeconds = 0, className }: TyingBowProps): React.JSX.Element {
  const time = (partDelay: number, duration: number): React.CSSProperties => ({
    animationDelay: `${String(delaySeconds + partDelay)}s`,
    animationDuration: `${String(duration)}s`,
  })
  return (
    <svg aria-hidden="true" viewBox="0 0 100 100" className={className}>
      <g transform={BowGeometry.OFFSET_TRANSFORM} fill="currentColor">
        <path
          d={BowGeometry.TAILS_PATH}
          className="tying-bow-tails"
          style={time(TieTiming.TAILS_DELAY_S, TieTiming.TAILS_S)}
        />
        <g className="tying-bow-tug" style={time(TieTiming.TUG_DELAY_S, TieTiming.TUG_S)}>
          <path
            d={BowGeometry.LOOPS_PATH}
            fill="none"
            stroke="currentColor"
            strokeWidth={BowGeometry.LOOPS_STROKE_WIDTH}
            strokeLinejoin="round"
            strokeLinecap="round"
            pathLength={1}
            className="tying-bow-loops"
            style={time(TieTiming.LOOPS_DELAY_S, TieTiming.LOOPS_S)}
          />
        </g>
        <circle
          cx={BowGeometry.KNOT_CENTER_X}
          cy={BowGeometry.KNOT_CENTER_Y}
          r={BowGeometry.KNOT_RADIUS}
          className="tying-bow-knot"
          style={time(TieTiming.KNOT_DELAY_S, TieTiming.KNOT_S)}
        />
      </g>
    </svg>
  )
}
