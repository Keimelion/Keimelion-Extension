import { describe, expect, it } from 'vitest'
import { MAX_SHOWN_COPIES, layOutCopies } from './added-gift-layout'

describe('layOutCopies', () => {
  it('lays a single gift straight in the middle', () => {
    expect(layOutCopies(1)).toEqual({ copies: [{ x: 0, y: 0, turnDegrees: 0 }], spread: 0 })
  })

  it('sets two copies side by side, the front one on the left', () => {
    const { copies, spread } = layOutCopies(2)

    expect(spread).toBe(14)
    expect(copies.map(({ x, turnDegrees }) => [x, turnDegrees])).toEqual([
      [-14, -3],
      [14, 5],
    ])
  })

  it('fans out ten copies at most', () => {
    const { copies, spread } = layOutCopies(100)

    expect(copies).toHaveLength(MAX_SHOWN_COPIES)
    expect(spread).toBe(60)
    expect(copies[0]).toEqual({ x: -60, y: 1, turnDegrees: -5 })
    expect(copies.at(-1)).toEqual({ x: 60, y: 1, turnDegrees: 6 })
  })
})
