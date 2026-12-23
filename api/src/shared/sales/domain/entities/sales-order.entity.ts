import { SalesOrderStatus } from "../enums/sales-order-status.enum";
import { SalesOrderLine } from "./sales-order-line.entity";

/** Domain entity for a Sales Order (00_BUSINESS_RULES.md Ch.48, ADR-011). */
export class SalesOrder {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly quotationId: bigint | null,
    public readonly orderNumber: string,
    public readonly currencyUuid: string,
    public readonly orderDate: Date,
    public readonly requestedDeliveryDate: Date,
    public readonly status: SalesOrderStatus,
    public readonly notes: string | null,
    public readonly lines: SalesOrderLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateSalesOrderProps {
  companyUuid: string;
  customerId: bigint;
  quotationId?: bigint | null;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  requestedDeliveryDate: Date;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateSalesOrderProps {
  currencyUuid?: string;
  orderDate?: Date;
  requestedDeliveryDate?: Date;
  status?: SalesOrderStatus;
  notes?: string | null;
  updatedBy?: bigint | null;
}
