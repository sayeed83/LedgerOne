/** Domain entity for a Goods Receipt Line (00_BUSINESS_RULES.md Ch.57.3, GRC-001–GRC-003, ADR-020). */
export class GoodsReceiptLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly goodsReceiptId: bigint,
    public readonly purchaseOrderLineId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly quantityReceived: string,
    public readonly quantityAccepted: string,
    public readonly quantityRejected: string,
    public readonly unitCost: string,
    public readonly batchNumber: string | null,
    public readonly stockMovementUuid: string | null,
    public readonly inspectionNotes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateGoodsReceiptLineProps {
  purchaseOrderLineId: bigint;
  productUuid: string;
  warehouseUuid: string;
  quantityReceived: string;
  unitCost: string;
  batchNumber?: string | null;
  createdBy?: bigint | null;
}
