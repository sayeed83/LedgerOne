import { GoodsReceiptStatus } from "../enums/goods-receipt-status.enum";
import { GoodsReceiptLine } from "./goods-receipt-line.entity";

/** Domain entity for a Goods Receipt (00_BUSINESS_RULES.md Ch.57, ADR-020). */
export class GoodsReceipt {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly purchaseOrderId: bigint,
    public readonly receiptNumber: string,
    public readonly receiptDate: Date,
    public readonly status: GoodsReceiptStatus,
    public readonly inspectedAt: Date | null,
    public readonly acceptedAt: Date | null,
    public readonly notes: string | null,
    public readonly lines: GoodsReceiptLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateGoodsReceiptProps {
  companyUuid: string;
  purchaseOrderId: bigint;
  receiptNumber: string;
  receiptDate: Date;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateGoodsReceiptProps {
  status?: GoodsReceiptStatus;
  inspectedAt?: Date | null;
  acceptedAt?: Date | null;
  updatedBy?: bigint | null;
}
