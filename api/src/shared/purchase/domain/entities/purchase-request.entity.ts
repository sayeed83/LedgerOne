import { PurchaseRequestStatus } from "../enums/purchase-request-status.enum";
import { PurchaseRequestLine } from "./purchase-request-line.entity";

/** Domain entity for a Purchase Request (00_BUSINESS_RULES.md Ch.55, ADR-018). */
export class PurchaseRequest {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly departmentUuid: string | null,
    public readonly requesterUserUuid: string,
    public readonly approverUserUuid: string | null,
    public readonly requestNumber: string,
    public readonly requestDate: Date,
    public readonly neededByDate: Date | null,
    public readonly status: PurchaseRequestStatus,
    public readonly justification: string | null,
    public readonly rejectionReason: string | null,
    public readonly submittedAt: Date | null,
    public readonly decidedAt: Date | null,
    public readonly lines: PurchaseRequestLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePurchaseRequestProps {
  companyUuid: string;
  departmentUuid?: string | null;
  requesterUserUuid: string;
  requestNumber: string;
  requestDate: Date;
  neededByDate?: Date | null;
  justification?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePurchaseRequestProps {
  departmentUuid?: string | null;
  requestDate?: Date;
  neededByDate?: Date | null;
  justification?: string | null;
  status?: PurchaseRequestStatus;
  approverUserUuid?: string | null;
  rejectionReason?: string | null;
  submittedAt?: Date | null;
  decidedAt?: Date | null;
  updatedBy?: bigint | null;
}
