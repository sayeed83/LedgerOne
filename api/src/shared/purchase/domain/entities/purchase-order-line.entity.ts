/** Domain entity for a Purchase Order Line (00_BUSINESS_RULES.md Ch.56.3, PO-003, ADR-019). */
export class PurchaseOrderLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly purchaseOrderId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly quantityOrdered: string,
    public readonly quantityReceived: string,
    public readonly quantityInvoiced: string,
    public readonly unitPrice: string,
    public readonly description: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseOrderLineProps {
  productUuid: string;
  warehouseUuid: string;
  quantityOrdered: string;
  unitPrice: string;
  description?: string | null;
  createdBy?: bigint | null;
}
