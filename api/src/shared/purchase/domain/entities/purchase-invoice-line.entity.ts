/** Domain entity for a Purchase Invoice Line (00_BUSINESS_RULES.md Ch.58.3, PIV-001, ADR-021). */
export class PurchaseInvoiceLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly purchaseInvoiceId: bigint,
    public readonly purchaseOrderLineId: bigint,
    public readonly productUuid: string,
    public readonly quantity: string,
    public readonly unitPrice: string,
    public readonly lineSubtotal: string,
    public readonly taxRate: string,
    public readonly taxAmount: string,
    public readonly lineTotal: string,
    public readonly description: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseInvoiceLineProps {
  purchaseOrderLineId: bigint;
  productUuid: string;
  quantity: string;
  unitPrice: string;
  lineSubtotal: string;
  taxRate: string;
  taxAmount: string;
  lineTotal: string;
  description?: string | null;
  createdBy?: bigint | null;
}
