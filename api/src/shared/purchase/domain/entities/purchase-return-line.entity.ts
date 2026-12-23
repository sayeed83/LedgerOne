/** Domain entity for a Purchase Return Line (00_BUSINESS_RULES.md Ch.60.3, PRT-001/PRT-002, ADR-023). */
export class PurchaseReturnLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly purchaseReturnId: bigint,
    public readonly goodsReceiptLineId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly quantityReturned: string,
    public readonly unitCost: string,
    public readonly stockMovementUuid: string | null,
    public readonly lineNotes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseReturnLineProps {
  goodsReceiptLineId: bigint;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  unitCost: string;
  lineNotes?: string | null;
  createdBy?: bigint | null;
}
