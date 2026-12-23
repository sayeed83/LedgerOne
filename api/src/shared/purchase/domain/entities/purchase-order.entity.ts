import { PurchaseOrderStatus } from "../enums/purchase-order-status.enum";
import { PurchaseOrderLine } from "./purchase-order-line.entity";

/** Domain entity for a Purchase Order (00_BUSINESS_RULES.md Ch.56, ADR-019). */
export class PurchaseOrder {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly vendorId: bigint,
    public readonly purchaseRequestId: bigint | null,
    public readonly orderNumber: string,
    public readonly currencyUuid: string,
    public readonly orderDate: Date,
    public readonly expectedDeliveryDate: Date,
    public readonly status: PurchaseOrderStatus,
    public readonly confirmedAt: Date | null,
    public readonly confirmedByUserUuid: string | null,
    public readonly notes: string | null,
    public readonly lines: PurchaseOrderLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseOrderProps {
  companyUuid: string;
  vendorId: bigint;
  purchaseRequestId?: bigint | null;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  expectedDeliveryDate: Date;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePurchaseOrderProps {
  currencyUuid?: string;
  orderDate?: Date;
  expectedDeliveryDate?: Date;
  status?: PurchaseOrderStatus;
  confirmedAt?: Date | null;
  confirmedByUserUuid?: string | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}
