import { QuotationStatus } from "../enums/quotation-status.enum";
import { QuotationLine } from "./quotation-line.entity";

/** Domain entity for a Quotation (00_BUSINESS_RULES.md Ch.47, ADR-010). */
export class Quotation {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly quotationNumber: string,
    public readonly currencyUuid: string,
    public readonly quotationDate: Date,
    public readonly validUntil: Date,
    public readonly status: QuotationStatus,
    public readonly revisionNumber: number,
    public readonly previousQuotationId: bigint | null,
    public readonly notes: string | null,
    public readonly lines: QuotationLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateQuotationProps {
  companyUuid: string;
  customerId: bigint;
  quotationNumber: string;
  currencyUuid: string;
  quotationDate: Date;
  validUntil: Date;
  revisionNumber?: number;
  previousQuotationId?: bigint | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateQuotationProps {
  customerId?: bigint;
  currencyUuid?: string;
  quotationDate?: Date;
  validUntil?: Date;
  status?: QuotationStatus;
  notes?: string | null;
  updatedBy?: bigint | null;
}
