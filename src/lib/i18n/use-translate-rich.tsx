import { Fragment } from 'react'
import type { MessageId } from './messages'
import { formatMessage, toMessageKey } from './messages'
import { browser } from 'wxt/browser'

type RichChunkRenderer = (chunks: React.ReactNode[]) => React.ReactNode

// Same signature as Keimelion-Web's useTranslateRich: `<tag>text</tag>` in a message is rendered
// by the function of the same name, `{name}` by a plain value.
export type RichTranslateValues = Record<string, string | number | RichChunkRenderer>

export type RichTranslateFn = (id: MessageId, values: RichTranslateValues) => React.ReactNode

// Tags do not nest in the messages that use them.
const TAG_PATTERN = /<(\w+)>(.*?)<\/\1>/g

export function useTranslateRich(): RichTranslateFn {
  return translateRich
}

export function translateRich(id: MessageId, values: RichTranslateValues): React.ReactNode {
  return formatRichMessage(browser.i18n.getMessage(toMessageKey(id)), values)
}

export function formatRichMessage(message: string, values: RichTranslateValues): React.ReactNode {
  const plainValues = Object.fromEntries(
    Object.entries(values).filter(
      (entry): entry is [string, string | number] => typeof entry[1] !== 'function',
    ),
  )
  const text = formatMessage(message, plainValues)
  const nodes: React.ReactNode[] = []
  let lastIndex = 0
  for (const match of text.matchAll(TAG_PATTERN)) {
    const [tagged, tag = '', chunk = ''] = match
    nodes.push(text.slice(lastIndex, match.index))
    const render = values[tag]
    nodes.push(
      <Fragment key={match.index}>
        {typeof render === 'function' ? render([chunk]) : chunk}
      </Fragment>,
    )
    lastIndex = match.index + tagged.length
  }
  nodes.push(text.slice(lastIndex))
  return nodes
}
