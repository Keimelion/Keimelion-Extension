import { describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { formatRichMessage } from './use-translate-rich'

describe('formatRichMessage', () => {
  it('renders each tag with its function and fills the plain values', () => {
    const { container } = render(
      <p>
        {formatRichMessage('Sent to <strong>{email}</strong>, see <link>the terms</link>.', {
          email: 'jane@example.com',
          strong: (chunks) => <strong>{chunks}</strong>,
          link: (chunks) => <a href="/legal">{chunks}</a>,
        })}
      </p>,
    )

    expect(container.innerHTML).toBe(
      '<p>Sent to <strong>jane@example.com</strong>, see <a href="/legal">the terms</a>.</p>',
    )
  })

  it('keeps the text of a tag that has no function', () => {
    const { container } = render(<p>{formatRichMessage('Read <terms>the terms</terms>.', {})}</p>)

    expect(container.textContent).toBe('Read the terms.')
  })
})
