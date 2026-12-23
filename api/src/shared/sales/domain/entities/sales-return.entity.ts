import { SalesReturnStatus } from "../enums/sales-return-status.enum";
import { SalesReturnLine } from "./sales-return-line.entity";

/** Domain entity for a Sales Return (00_BUSINESS_RULES.md Ch.52, ADR-015). */
export class SalesReturn {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly invoiceId: bigint,
    public readonly warehouseUuid: string,
    public readonly returnNumber: string,
    public readonly returnDate: Date,
    public readonly status: SalesReturnStatus,
    public readonly creditNoteUuid: string | null,
    public readonly approvedAt: Date | null,
    public readonly receivedAt: Date | null,
    public readonly inspectedAt: Date | null,
    public readonly completedAt: Date | null,
    public readonly reason: string | null,
    public readonly notes: string | null,
    public readonly lines: SalesReturnLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateSalesReturnProps {
  companyUuid: string;
  customerId: bigint;
  invoiceId: bigint;
  warehouseUuid: string;
  returnNumber: string;
  returnDate: Date;
  reason?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateSalesReturnProps {
  status?: SalesReturnStatus;
  creditNoteUuid?: string | null;
  approvedAt?: Date | null;
  receivedAt?: Date | null;
  inspectedAt?: Date | null;
  completedAt?: Date | null;
  updatedBy?: bigint | null;
}
