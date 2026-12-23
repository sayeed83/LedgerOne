import { DeliveryStatus } from "../enums/delivery-status.enum";
import { DeliveryLine } from "./delivery-line.entity";

/** Domain entity for a Delivery (00_BUSINESS_RULES.md Ch.49, ADR-012). */
export class Delivery {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly salesOrderId: bigint,
    public readonly deliveryNumber: string,
    public readonly deliveryDate: Date,
    public readonly status: DeliveryStatus,
    public readonly shippingAddress: string | null,
    public readonly carrierName: string | null,
    public readonly trackingNumber: string | null,
    public readonly notes: string | null,
    public readonly lines: DeliveryLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateDeliveryProps {
  companyUuid: string;
  salesOrderId: bigint;
  deliveryNumber: string;
  deliveryDate: Date;
  shippingAddress?: string | null;
  carrierName?: string | null;
  trackingNumber?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateDeliveryProps {
  status?: DeliveryStatus;
  updatedBy?: bigint | null;
}
