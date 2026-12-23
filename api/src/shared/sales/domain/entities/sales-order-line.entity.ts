/** Domain entity for a Sales Order Line (00_BUSINESS_RULES.md Ch.48.3, SO-003, ADR-011 §3). */
export class SalesOrderLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly salesOrderId: bigint,
    public readonly productUuid: string,
    public readonly warehouseUuid: string,
    public readonly priceListUuid: string | null,
    public readonly quantityOrdered: string,
    public readonly quantityDelivered: string,
    public readonly quantityInvoiced: string,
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

export interface CreateSalesOrderLineProps {
  productUuid: string;
  warehouseUuid: string;
  priceListUuid?: string | null;
  quantityOrdered: string;
  unitPrice: string;
  isManualPrice?: boolean;
  description?: string | null;
  createdBy?: bigint | null;
}
