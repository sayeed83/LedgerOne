import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { CrmCustomer } from "../domain/entities/crm-customer.entity";
import { CrmCommunicationPreference } from "../domain/enums/crm-communication-preference.enum";
import { LeadSource } from "../domain/enums/lead-source.enum";
import { CrmCustomerNotFoundError, CrmCustomerValidationError } from "../domain/errors/crm.errors";
import { ICrmRepository } from "../domain/interfaces/crm-repository.interface";
import { CRM_CUSTOMER_PERMISSIONS, requireCrmCustomerPermission } from "./crm-customer-authorization";

export interface CrmCustomerServiceDeps {
  repository: ICrmRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Creates a CRM-context Customer (Ch.74, CRC-001–CRC-003), deliberately separate
 * from Sales's transactional Customer (Ch.45).
 */
export async function createCrmCustomer(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    displayName: string;
    email?: string | null;
    phone?: string | null;
    leadSource?: LeadSource | null;
    communicationPreference?: CrmCommunicationPreference;
    relationshipOwnerUserUuid: string;
    salesCustomerUuid?: string | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.create,
  );

  const displayName = input.displayName.trim();
  if (!displayName) {
    throw new CrmCustomerValidationError("displayName is required.");
  }
  const relationshipOwnerUserUuid = input.relationshipOwnerUserUuid.trim();
  if (!relationshipOwnerUserUuid) {
    throw new CrmCustomerValidationError("relationshipOwnerUserUuid is required (CRC-002).");
  }

  return deps.repository.createCrmCustomer(input.tenantId, {
    companyUuid: input.companyUuid,
    displayName,
    email: normalizeOptional(input.email),
    phone: normalizeOptional(input.phone),
    leadSource: input.leadSource ?? null,
    communicationPreference: input.communicationPreference ?? CrmCommunicationPreference.Email,
    relationshipOwnerUserUuid,
    salesCustomerUuid: normalizeOptional(input.salesCustomerUuid),
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getCrmCustomer(
  input: { tenantId: bigint; userUuid: string; crmCustomerUuid: string },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.view,
  );
  const customer = await deps.repository.findCrmCustomerByUuid(input.tenantId, input.crmCustomerUuid);
  if (!customer) {
    throw new CrmCustomerNotFoundError(input.crmCustomerUuid);
  }
  return customer;
}

export async function listCrmCustomersByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; ownerUserUuid?: string },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer[]> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.view,
  );
  return deps.repository.listCrmCustomersByCompany(input.tenantId, input.companyUuid, input.ownerUserUuid);
}

/** Updates CRM relationship fields only — never alters Sales-context data (CRC-003). */
export async function updateCrmCustomer(
  input: {
    tenantId: bigint;
    userUuid: string;
    crmCustomerUuid: string;
    displayName?: string;
    email?: string | null;
    phone?: string | null;
    leadSource?: LeadSource | null;
    communicationPreference?: CrmCommunicationPreference;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findCrmCustomerByUuid(input.tenantId, input.crmCustomerUuid);
  if (!existing) {
    throw new CrmCustomerNotFoundError(input.crmCustomerUuid);
  }

  const nextDisplayName = input.displayName !== undefined ? input.displayName.trim() : existing.displayName;
  if (!nextDisplayName) {
    throw new CrmCustomerValidationError("displayName cannot be empty.");
  }

  return deps.repository.updateCrmCustomer(input.tenantId, existing.uuid, {
    displayName: nextDisplayName,
    email: input.email !== undefined ? normalizeOptional(input.email) : undefined,
    phone: input.phone !== undefined ? normalizeOptional(input.phone) : undefined,
    leadSource: input.leadSource,
    communicationPreference: input.communicationPreference,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Reassigns relationship ownership under dedicated `APPROVE` permission (CRC-002, Ch.74.13). */
export async function assignCrmCustomerOwner(
  input: {
    tenantId: bigint;
    userUuid: string;
    crmCustomerUuid: string;
    relationshipOwnerUserUuid: string;
    updatedBy?: bigint | null;
  },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.assignOwner,
  );

  const existing = await deps.repository.findCrmCustomerByUuid(input.tenantId, input.crmCustomerUuid);
  if (!existing) {
    throw new CrmCustomerNotFoundError(input.crmCustomerUuid);
  }
  const ownerUuid = input.relationshipOwnerUserUuid.trim();
  if (!ownerUuid) {
    throw new CrmCustomerValidationError("relationshipOwnerUserUuid is required (CRC-002).");
  }

  return deps.repository.updateCrmCustomer(input.tenantId, existing.uuid, {
    relationshipOwnerUserUuid: ownerUuid,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Sets or clears the explicit cross-reference to a Sales-context Customer (CRC-001).
 * Never queries or modifies the Sales module (CRC-003).
 */
export async function linkSalesCustomer(
  input: {
    tenantId: bigint;
    userUuid: string;
    crmCustomerUuid: string;
    salesCustomerUuid: string | null;
    updatedBy?: bigint | null;
  },
  deps: CrmCustomerServiceDeps,
): Promise<CrmCustomer> {
  await requireCrmCustomerPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CRM_CUSTOMER_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findCrmCustomerByUuid(input.tenantId, input.crmCustomerUuid);
  if (!existing) {
    throw new CrmCustomerNotFoundError(input.crmCustomerUuid);
  }

  return deps.repository.updateCrmCustomer(input.tenantId, existing.uuid, {
    salesCustomerUuid: normalizeOptional(input.salesCustomerUuid),
    updatedBy: input.updatedBy ?? null,
  });
}
