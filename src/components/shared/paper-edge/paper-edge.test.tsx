// Copied from Keimelion-Web src/components/shared/paper-edge/paper-edge.test.tsx, keep in sync.
import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PaperEdge, PaperEdgeVariants } from './paper-edge'

describe('PaperEdge', () => {
  it('prints the dotted edge in the paper of the occasion', () => {
    const { container } = render(<PaperEdge occasionSlug="wedding" />)

    expect(container.querySelector('pattern rect')).toHaveClass('fill-paper-lilac')
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('falls back to the default paper without an occasion', () => {
    const { container } = render(<PaperEdge occasionSlug={null} />)

    expect(container.querySelector('pattern rect')).toHaveClass('fill-paper-mint')
  })

  it('bites dots of the card colour out of the paper, without a line', () => {
    const { container } = render(
      <PaperEdge occasionSlug="wedding" variant={PaperEdgeVariants.BITES} />,
    )

    expect(container.querySelector('pattern rect')).toHaveClass('fill-paper-lilac')
    expect(container.querySelector('pattern circle')).toHaveClass('fill-raised')
    expect(container.querySelector('.fill-gift-ribbon')).not.toBeInTheDocument()
  })
})
