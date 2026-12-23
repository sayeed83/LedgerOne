/** Domain entity for a Purchase Request Line (00_BUSINESS_RULES.md Ch.55.8, ADR-018). */
export class PurchaseRequestLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly purchaseRequestId: bigint,
    public readonly productUuid: string | null,
    public readonly description: string | null,
    public readonly quantity: string,
    public readonly estimatedUnitPrice: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseRequestLineProps {
  productUuid?: string | null;
  description?: string | null;
  quantity: string;
  estimatedUnitPrice?: string | null;
  createdBy?: bigint | null;
}
