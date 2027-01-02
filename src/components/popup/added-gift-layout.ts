// Where the copies of an added gift sit on the card, from the artboards: one copy lies straight in
// the middle, two are 28px apart, and ten fan out over the whole width.
export const MAX_SHOWN_COPIES = 10

const PAIR_COUNT = 2
const PAIR_SPREAD_PX = 14
const FULL_SPREAD_PX = 60
const PAIR_FRONT_TURN_DEGREES = -3
const FULL_FRONT_TURN_DEGREES = -5
const PAIR_BACK_TURN_DEGREES = 5
const FULL_BACK_TURN_DEGREES = 6
// The middle of a full fan is higher than its ends
const FULL_ARC_SLOPE_PX = 3
const FULL_ARC_LIFT_PX = 2

export interface CopyPlacement {
  x: number
  y: number
  turnDegrees: number
}

interface CopiesLayout {
  // Front copy first
  copies: CopyPlacement[]
  // Distance of the outer copies from the middle
  spread: number
}

export function layOutCopies(quantity: number): CopiesLayout {
  const count = Math.min(quantity, MAX_SHOWN_COPIES)
  if (count < PAIR_COUNT) return { copies: [{ x: 0, y: 0, turnDegrees: 0 }], spread: 0 }

  const fullness = (count - PAIR_COUNT) / (MAX_SHOWN_COPIES - PAIR_COUNT)
  const spread = interpolate(PAIR_SPREAD_PX, FULL_SPREAD_PX, fullness)
  const frontTurn = interpolate(PAIR_FRONT_TURN_DEGREES, FULL_FRONT_TURN_DEGREES, fullness)
  const backTurn = interpolate(PAIR_BACK_TURN_DEGREES, FULL_BACK_TURN_DEGREES, fullness)
  const copies = Array.from({ length: count }, (_, position) => {
    const progress = position / (count - 1)
    // From -1, the front copy, to 1, the back one
    const side = progress * 2 - 1
    return {
      x: side * spread,
      y: (Math.abs(side) * FULL_ARC_SLOPE_PX - FULL_ARC_LIFT_PX) * fullness,
      turnDegrees: interpolate(frontTurn, backTurn, progress),
    }
  })
  return { copies, spread }
}

function interpolate(from: number, to: number, progress: number): number {
  return from + (to - from) * progress
}
