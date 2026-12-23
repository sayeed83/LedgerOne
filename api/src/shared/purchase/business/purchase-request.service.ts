import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PurchaseRequest } from "../domain/entities/purchase-request.entity";
import { CreatePurchaseRequestLineProps } from "../domain/entities/purchase-request-line.entity";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import {
  InvalidPurchaseRequestLineError,
  InvalidPurchaseRequestStatusTransitionError,
  PurchaseRequestAlreadyExistsError,
  PurchaseRequestNotFoundError,
  PurchaseRequestSelfApprovalError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { PURCHASE_REQUEST_PERMISSIONS, requirePurchaseRequestPermission } from "./purchase-request-authorization";

const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

function isPositiveDecimal(value: string): boolean {
  return UNSIGNED_DECIMAL.test(value) && Number(value) > 0;
}

function isNonNegativeDecimal(value: string): boolean {
  return UNSIGNED_DECIMAL.test(value);
}

export interface PurchaseRequestLineInput {
  productUuid?: string | null;
  description?: string | null;
  quantity: string;
  estimatedUnitPrice?: string | null;
}

function validateAndPrepareLines(lines: PurchaseRequestLineInput[], createdBy: bigint | null): CreatePurchaseRequestLineProps[] {
  if (lines.length === 0) {
    throw new InvalidPurchaseRequestLineError("A Purchase Request must include at least one line item.");
  }
  return lines.map((line) => {
    const hasProduct = Boolean(line.productUuid);
    const hasDesc = Boolean(line.description && line.description.trim().length > 0);
    if (!hasProduct && !hasDesc) {
      throw new InvalidPurchaseRequestLineError("Each line must specify a Product or a service description (Ch.55.8).");
    }
    if (!isPositiveDecimal(line.quantity)) {
      throw new InvalidPurchaseRequestLineError(`Line quantity '${line.quantity}' must be greater than zero (Ch.55.8).`);
    }
    if (line.estimatedUnitPrice && !isNonNegativeDecimal(line.estimatedUnitPrice)) {
      throw new InvalidPurchaseRequestLineError(`Estimated unit price '${line.estimatedUnitPrice}' must be non-negative.`);
    }
    return {
      productUuid: line.productUuid ?? null,
      description: line.description?.trim() || null,
      quantity: line.quantity,
      estimatedUnitPrice: line.estimatedUnitPrice ?? null,
      createdBy,
    };
  });
}

export interface CreatePurchaseRequestInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  departmentUuid?: string | null;
  requestNumber: string;
  requestDate: Date;
  neededByDate?: Date | null;
  justification?: string | null;
  lines: PurchaseRequestLineInput[];
  createdBy?: bigint | null;
}

export async function createPurchaseRequest(
  input: CreatePurchaseRequestInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.create,
  );

  const existing = await deps.repository.findPurchaseRequestByNumber(input.tenantId, input.companyUuid, input.requestNumber);
  if (existing) {
    throw new PurchaseRequestAlreadyExistsError(input.companyUuid, input.requestNumber);
  }

  const lines = validateAndPrepareLines(input.lines, input.createdBy ?? null);
  return deps.repository.createPurchaseRequest(
    input.tenantId,
    {
      companyUuid: input.companyUuid,
      departmentUuid: input.departmentUuid ?? null,
      requesterUserUuid: input.userUuid,
      requestNumber: input.requestNumber,
      requestDate: input.requestDate,
      neededByDate: input.neededByDate ?? null,
      justification: input.justification ?? null,
      createdBy: input.createdBy ?? null,
    },
    lines,
  );
}

export async function getPurchaseRequest(
  input: { tenantId: bigint; userUuid: string; purchaseRequestUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.view,
  );
  const request = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!request) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  return request;
}

export async function listPurchaseRequestsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseRequest[]> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.view,
  );
  return deps.repository.listPurchaseRequestsByCompany(input.tenantId, input.companyUuid);
}

export async function updatePurchaseRequest(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseRequestUuid: string;
    departmentUuid?: string | null;
    requestDate?: Date;
    neededByDate?: Date | null;
    justification?: string | null;
    lines?: PurchaseRequestLineInput[];
    updatedBy?: bigint | null;
  },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.edit,
  );
  const existing = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!existing) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  if (existing.status !== PurchaseRequestStatus.Draft) {
    throw new InvalidPurchaseRequestStatusTransitionError(existing.status, PurchaseRequestStatus.Draft);
  }

  const lines = input.lines ? validateAndPrepareLines(input.lines, input.updatedBy ?? null) : undefined;
  return deps.repository.updatePurchaseRequest(
    input.tenantId,
    existing.uuid,
    {
      departmentUuid: input.departmentUuid,
      requestDate: input.requestDate,
      neededByDate: input.neededByDate,
      justification: input.justification,
      updatedBy: input.updatedBy ?? null,
    },
    lines,
  );
}

export async function submitPurchaseRequest(
  input: { tenantId: bigint; userUuid: string; purchaseRequestUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.submit,
  );
  const existing = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!existing) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  if (existing.status !== PurchaseRequestStatus.Draft) {
    throw new InvalidPurchaseRequestStatusTransitionError(existing.status, PurchaseRequestStatus.PendingApproval);
  }
  return deps.repository.updatePurchaseRequest(input.tenantId, existing.uuid, {
    status: PurchaseRequestStatus.PendingApproval,
    submittedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function approvePurchaseRequest(
  input: { tenantId: bigint; userUuid: string; purchaseRequestUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.approve,
  );
  const existing = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!existing) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  if (existing.status !== PurchaseRequestStatus.PendingApproval) {
    throw new InvalidPurchaseRequestStatusTransitionError(existing.status, PurchaseRequestStatus.Approved);
  }
  if (existing.requesterUserUuid === input.userUuid) {
    throw new PurchaseRequestSelfApprovalError(input.userUuid);
  }
  return deps.repository.updatePurchaseRequest(input.tenantId, existing.uuid, {
    status: PurchaseRequestStatus.Approved,
    approverUserUuid: input.userUuid,
    decidedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function rejectPurchaseRequest(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseRequestUuid: string;
    rejectionReason?: string | null;
    updatedBy?: bigint | null;
  },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<PurchaseRequest> {
  await requirePurchaseRequestPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_REQUEST_PERMISSIONS.approve,
  );
  const existing = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!existing) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  if (existing.status !== PurchaseRequestStatus.PendingApproval) {
    throw new InvalidPurchaseRequestStatusTransitionError(existing.status, PurchaseRequestStatus.Rejected);
  }
  if (existing.requesterUserUuid === input.userUuid) {
    throw new PurchaseRequestSelfApprovalError(input.userUuid);
  }
  return deps.repository.updatePurchaseRequest(input.tenantId, existing.uuid, {
    status: PurchaseRequestStatus.Rejected,
    approverUserUuid: input.userUuid,
    rejectionReason: input.rejectionReason ?? null,
    decidedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}
