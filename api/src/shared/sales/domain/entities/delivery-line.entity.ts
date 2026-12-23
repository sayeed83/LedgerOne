/** Domain entity for a Delivery Line (00_BUSINESS_RULES.md Ch.49.3, DLV-001/DLV-002, ADR-012 §2). */
export class DeliveryLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly deliveryId: bigint,
    public readonly salesOrderLineId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly quantity: string,
    public readonly stockMovementUuid: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateDeliveryLineProps {
  salesOrderLineId: bigint;
  productUuid: string;
  warehouseUuid: string;
  quantity: string;
  createdBy?: bigint | null;
}
