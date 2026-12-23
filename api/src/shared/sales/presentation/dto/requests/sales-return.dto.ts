import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const salesReturnUuidParamSchema = z.object({
  salesReturnUuid: z.string().uuid(),
});

export const listSalesReturnsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  invoiceUuid: z.string().uuid().optional(),
});

export const createSalesReturnRequestSchema = z.object({
  invoiceUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  returnNumber: z.string().min(1).max(50),
  returnDate: calendarDateSchema,
  reason: z.string().max(255).nullable().optional(),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        invoiceLineUuid: z.string().uuid(),
        quantityReturned: z.string().min(1),
        warehouseUuid: z.string().uuid().optional(),
      }),
    )
    .min(1),
});

export const inspectSalesReturnRequestSchema = z.object({
  lines: z
    .array(
      z.object({
        salesReturnLineUuid: z.string().uuid(),
        quantityResalable: z.string().min(1),
        quantityDamaged: z.string().min(1),
        inspectionNotes: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const completeSalesReturnRequestSchema = z.object({
  creditNoteNumber: z.string().min(1).max(50),
});
