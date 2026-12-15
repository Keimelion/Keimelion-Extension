import { z } from 'zod'
import {
  itemGtinSchema,
  itemImageUrlSchema,
  itemNameSchema,
  itemSourceUrlSchema,
  scrapedPriceSchema,
  supportedCurrencyEnum,
} from '@keimelion/sdk/schemas'

// The product read from the open page, in the fields of the SDK add-product request: what the
// popup prefills. Each field is null when the page did not give a value the API accepts.
export const productDraftSchema = z.object({
  name: itemNameSchema.nullable(),
  imageUrl: itemImageUrlSchema.nullable(),
  price: scrapedPriceSchema.nullable(),
  currency: supportedCurrencyEnum.nullable(),
  gtin: itemGtinSchema.nullable(),
  sourceUrl: itemSourceUrlSchema.nullable(),
})

export type ProductDraft = z.output<typeof productDraftSchema>
