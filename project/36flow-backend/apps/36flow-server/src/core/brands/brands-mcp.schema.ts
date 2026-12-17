import { z } from 'zod'

export const GetBrandByIdSchema = z.object({
  brandId: z.string().describe('Brand ID'),
})

export const GetBrandByNameSchema = z.object({
  name: z.string().describe('Brand name to look up'),
})