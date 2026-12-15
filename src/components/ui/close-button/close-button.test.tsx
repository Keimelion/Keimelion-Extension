// Copied from Keimelion-Web src/components/ui/close-button/close-button.test.tsx, keep in sync.
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/test-utils'
import { CloseButton } from './close-button'

describe('CloseButton', () => {
  it('reads Close by default and runs its click handler', async () => {
    const user = userEvent.setup()
    const onClick = vi.fn()
    renderWithIntl(<CloseButton label={null} onClick={onClick} />)

    await user.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('takes a more precise label when closing means something else', () => {
    renderWithIntl(<CloseButton label="Dismiss the tip" />)

    expect(screen.getByRole('button', { name: 'Dismiss the tip' })).toHaveAttribute(
      'type',
      'button',
    )
  })
})
