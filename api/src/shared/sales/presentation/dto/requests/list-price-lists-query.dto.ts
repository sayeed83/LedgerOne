import { z } from "zod";

export const listPriceListsByCompanyQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const listPriceListLinesQuerySchema = z.object({
  productUuid: z.string().uuid().optional(),
});

export type ListPriceListsByCompanyQuery = z.infer<typeof listPriceListsByCompanyQuerySchema>;
export type ListPriceListLinesQuery = z.infer<typeof listPriceListLinesQuerySchema>;
