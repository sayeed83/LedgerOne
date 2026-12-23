import { z } from "zod";
import { QuotationStatus } from "../../../business/sales-types";

export const quotationLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  priceListUuid: z.string().uuid().nullable(),
  quantity: z.string(),
  unitPrice: z.string(),
  isManualPrice: z.boolean(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const quotationResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  quotationNumber: z.string(),
  currencyUuid: z.string().uuid(),
  quotationDate: z.string(),
  validUntil: z.string(),
  status: z.nativeEnum(QuotationStatus),
  revisionNumber: z.number().int(),
  notes: z.string().nullable(),
  lines: z.array(quotationLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type QuotationResponse = z.infer<typeof quotationResponseSchema>;

interface QuotationLineLike {
  uuid: string;
  productUuid: string;
  priceListUuid: string | null;
  quantity: string;
  unitPrice: string;
  isManualPrice: boolean;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface QuotationLike {
  uuid: string;
  companyUuid: string;
  quotationNumber: string;
  currencyUuid: string;
  quotationDate: Date;
  validUntil: Date;
  status: QuotationStatus;
  revisionNumber: number;
  notes: string | null;
  lines: QuotationLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Omits internal `id`/`tenantId`/`customerId`/`quotationId`/`previousQuotationId`/audit fields (PK-003). */
export function toQuotationResponse(quotation: QuotationLike): QuotationResponse {
  return {
    uuid: quotation.uuid,
    companyUuid: quotation.companyUuid,
    quotationNumber: quotation.quotationNumber,
    currencyUuid: quotation.currencyUuid,
    quotationDate: toIsoDate(quotation.quotationDate),
    validUntil: toIsoDate(quotation.validUntil),
    status: quotation.status,
    revisionNumber: quotation.revisionNumber,
    notes: quotation.notes,
    lines: quotation.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      priceListUuid: line.priceListUuid,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      isManualPrice: line.isManualPrice,
      description: line.description,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: quotation.createdAt,
    updatedAt: quotation.updatedAt,
  };
}
