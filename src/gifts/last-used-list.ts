import { storage } from 'wxt/utils/storage'
import { z } from 'zod'

const lastUsedListIdSchema = z.guid()

const lastUsedListItem = storage.defineItem<unknown>('local:lastUsedListId')

export async function readLastUsedListId(): Promise<string | null> {
  const parsed = lastUsedListIdSchema.safeParse(await lastUsedListItem.getValue())
  return parsed.success ? parsed.data : null
}

export async function saveLastUsedListId(listId: string): Promise<void> {
  await lastUsedListItem.setValue(listId)
}
