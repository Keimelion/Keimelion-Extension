import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TyingBow } from './tying-bow'

describe('TyingBow', () => {
  it('draws the whole bow, hidden from assistive technologies', () => {
    const { container } = render(<TyingBow className="size-12" />)

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    expect(container.querySelectorAll('path, circle')).toHaveLength(3)
  })

  it('starts with the loops, after the delay', () => {
    const { container } = render(<TyingBow delaySeconds={0.5} />)

    expect(container.querySelector('.tying-bow-loops')).toHaveStyle({ animationDelay: '0.5s' })
  })
})
