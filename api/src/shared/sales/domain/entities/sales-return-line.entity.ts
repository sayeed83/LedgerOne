/** Domain entity for a Sales Return Line (00_BUSINESS_RULES.md Ch.52.3, §52.12, SRT-001/SRT-002, ADR-015). */
export class SalesReturnLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly salesReturnId: bigint,
    public readonly invoiceLineId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly quantityReturned: string,
    public readonly quantityResalable: string,
    public readonly quantityDamaged: string,
    public readonly stockMovementUuid: string | null,
    public readonly inspectionNotes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateSalesReturnLineProps {
  invoiceLineId: bigint;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  createdBy?: bigint | null;
}
