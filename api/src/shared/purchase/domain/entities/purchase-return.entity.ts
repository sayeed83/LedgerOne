import { PurchaseReturnReason } from "../enums/purchase-return-reason.enum";
import { PurchaseReturnStatus } from "../enums/purchase-return-status.enum";
import { PurchaseReturnLine } from "./purchase-return-line.entity";

/** Domain entity for a Purchase Return (00_BUSINESS_RULES.md Ch.60, ADR-023). */
export class PurchaseReturn {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly vendorId: bigint,
    public readonly goodsReceiptId: bigint,
    public readonly purchaseInvoiceId: bigint | null,
    public readonly returnNumber: string,
    public readonly returnDate: Date,
    public readonly status: PurchaseReturnStatus,
    public readonly reason: PurchaseReturnReason,
    public readonly debitNoteUuid: string | null,
    public readonly shippedAt: Date | null,
    public readonly completedAt: Date | null,
    public readonly notes: string | null,
    public readonly lines: PurchaseReturnLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseReturnProps {
  companyUuid: string;
  vendorId: bigint;
  goodsReceiptId: bigint;
  purchaseInvoiceId?: bigint | null;
  returnNumber: string;
  returnDate: Date;
  reason: PurchaseReturnReason;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePurchaseReturnProps {
  status?: PurchaseReturnStatus;
  purchaseInvoiceId?: bigint | null;
  debitNoteUuid?: string | null;
  shippedAt?: Date | null;
  completedAt?: Date | null;
  updatedBy?: bigint | null;
}
