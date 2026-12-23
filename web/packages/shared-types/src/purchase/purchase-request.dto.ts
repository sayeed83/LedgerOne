// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 55 — Purchase Request (ADR-018).

export enum PurchaseRequestStatus {
  Draft = "DRAFT",
  PendingApproval = "PENDING_APPROVAL",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Converted = "CONVERTED",
}

export interface PurchaseRequestLineResponseDto {
  uuid: string;
  productUuid: string | null;
  description: string | null;
  quantity: string;
  estimatedUnitPrice: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseRequestResponseDto {
  uuid: string;
  companyUuid: string;
  departmentUuid: string | null;
  requesterUserUuid: string;
  approverUserUuid: string | null;
  requestNumber: string;
  requestDate: string;
  neededByDate: string | null;
  status: PurchaseRequestStatus;
  justification: string | null;
  rejectionReason: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  lines: PurchaseRequestLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseRequestDto {
  companyUuid: string;
  departmentUuid?: string | null;
  requestNumber: string;
  requestDate: string;
  neededByDate?: string | null;
  justification?: string | null;
  lines: {
    productUuid?: string | null;
    description?: string | null;
    quantity: string;
    estimatedUnitPrice?: string | null;
  }[];
}
