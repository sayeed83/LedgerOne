import { z } from "zod";
import { PaymentMethod } from "../../../business/sales-types";
import { calendarDateSchema } from "./price-list-common.schema";

export const collectionUuidParamSchema = z.object({
  collectionUuid: z.string().uuid(),
});

export const listCollectionsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  customerUuid: z.string().uuid().optional(),
});

export const arAgingQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  asOfDate: calendarDateSchema,
});

const allocationSchema = z.object({
  invoiceUuid: z.string().uuid(),
  allocatedAmount: z.string().min(1),
});

export const createCollectionRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  customerUuid: z.string().uuid(),
  collectionNumber: z.string().min(1).max(50),
  currencyUuid: z.string().uuid(),
  collectionDate: calendarDateSchema,
  paymentMethod: z.nativeEnum(PaymentMethod),
  totalAmount: z.string().min(1),
  referenceNumber: z.string().max(100).nullable().optional(),
  receiptVoucherUuid: z.string().uuid().nullable().optional(),
  cashOrBankAccountUuid: z.string().uuid(),
  receivableAccountUuid: z.string().uuid(),
  notes: z.string().nullable().optional(),
  allocations: z.array(allocationSchema).optional(),
});

export const allocateCollectionRequestSchema = z.object({
  allocations: z.array(allocationSchema).min(1),
});
