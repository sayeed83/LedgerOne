import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const purchaseRequestUuidParamSchema = z.object({
  purchaseRequestUuid: z.string().uuid(),
});

export const listPurchaseRequestsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

const lineSchema = z.object({
  productUuid: z.string().uuid().nullable().optional(),
  description: z.string().max(255).nullable().optional(),
  quantity: z.string().min(1),
  estimatedUnitPrice: z.string().min(1).nullable().optional(),
});

export const createPurchaseRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  departmentUuid: z.string().uuid().nullable().optional(),
  requestNumber: z.string().min(1).max(50),
  requestDate: calendarDateSchema,
  neededByDate: calendarDateSchema.nullable().optional(),
  justification: z.string().nullable().optional(),
  lines: z.array(lineSchema).min(1),
});

export const updatePurchaseRequestSchema = z.object({
  departmentUuid: z.string().uuid().nullable().optional(),
  requestDate: calendarDateSchema.optional(),
  neededByDate: calendarDateSchema.nullable().optional(),
  justification: z.string().nullable().optional(),
  lines: z.array(lineSchema).min(1).optional(),
});

export const rejectPurchaseRequestSchema = z.object({
  rejectionReason: z.string().max(500).nullable().optional(),
});
