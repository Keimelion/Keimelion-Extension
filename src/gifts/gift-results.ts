// A list the user can add gifts to, as the popup's picker shows it.
export interface ListOption {
  id: string
  title: string
  eventDate: string | null
  itemCount: number
  occasionSlug: string | null
  // False for a list shared with the user as an editor
  isOwned: boolean
}

// An occasion a new list can have.
export interface OccasionOption {
  id: string
  slug: string
  // In English
  label: string
}

export interface ListOptions {
  lists: ListOption[]
  // Empty when they could not be loaded
  occasions: OccasionOption[]
  // null when nothing was added yet, or when that list is no longer available
  lastUsedListId: string | null
}

export interface AddedGift {
  listItemId: string
}

export interface GiftFailure {
  // An `ErrorCode` of the API or a `ClientErrorCode` of the SDK client
  errorCode: string
  // Request fields the API rejected, from its validation issues
  rejectedFields: string[]
  // Set when the product is already in the list (LIST_ITEM_ALREADY_EXISTS)
  existingItem: ExistingListItem | null
}

export interface ExistingListItem {
  listItemId: string
  quantityDesired: number
}

export type GiftResult<T> =
  { isSuccess: true; data: T } | { isSuccess: false; failure: GiftFailure }
