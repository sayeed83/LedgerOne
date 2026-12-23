/** Domain entity for a Quotation Line (00_BUSINESS_RULES.md Ch.47.3, ADR-010 §2). */
export class QuotationLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly quotationId: bigint,
    public readonly productUuid: string,
    public readonly priceListUuid: string | null,
    public readonly quantity: string,
    public readonly unitPrice: string,
    public readonly isManualPrice: boolean,
    public readonly description: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateQuotationLineProps {
  productUuid: string;
  priceListUuid?: string | null;
  quantity: string;
  unitPrice: string;
  isManualPrice?: boolean;
  description?: string | null;
  createdBy?: bigint | null;
}
