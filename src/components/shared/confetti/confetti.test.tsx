import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Confetti } from './confetti'

describe('Confetti', () => {
  it('drops decorative pieces hidden from assistive technologies', () => {
    render(<Confetti />)

    const confetti = screen.getByTestId('confetti')
    expect(confetti).toHaveAttribute('aria-hidden', 'true')
    expect(confetti.children).toHaveLength(12)
  })

  it('leaves the pieces invisible without their animation, as with reduced motion', () => {
    render(<Confetti />)

    for (const sway of screen.getByTestId('confetti').children) {
      expect(sway.firstElementChild).toHaveClass('opacity-0')
    }
  })

  it('waits for the start delay before the first piece', () => {
    render(<Confetti startDelaySeconds={0.5} />)

    const [first] = screen.getByTestId('confetti').children
    expect((first as HTMLElement).style.getPropertyValue('--confetti-delay')).toBe('0.5s')
  })
})
