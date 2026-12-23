import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Vendor } from "../domain/entities/vendor.entity";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import {
  InvalidVendorBankingError,
  InvalidVendorStatusTransitionError,
  VendorAlreadyExistsError,
  VendorNotFoundError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { VENDOR_PERMISSIONS, requireVendorPermission } from "./vendor-authorization";

export interface CreateVendorInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  name: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  paymentTerms?: string | null;
  defaultTaxGroupUuid?: string | null;
  createdBy?: bigint | null;
}

export async function createVendor(
  input: CreateVendorInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.create);

  const existing = await deps.repository.findVendorByName(input.tenantId, input.companyUuid, input.name);
  if (existing) {
    throw new VendorAlreadyExistsError(input.companyUuid, input.name);
  }

  return deps.repository.createVendor(input.tenantId, {
    companyUuid: input.companyUuid,
    name: input.name,
    addressLine1: input.addressLine1 ?? null,
    addressLine2: input.addressLine2 ?? null,
    city: input.city ?? null,
    region: input.region ?? null,
    postalCode: input.postalCode ?? null,
    countryCode: input.countryCode ?? null,
    paymentTerms: input.paymentTerms ?? null,
    defaultTaxGroupUuid: input.defaultTaxGroupUuid ?? null,
    createdBy: input.createdBy ?? null,
  });
}

export async function getVendor(
  input: { tenantId: bigint; userUuid: string; vendorUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.view);
  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  return vendor;
}

export async function listVendorsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Vendor[]> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.view);
  return deps.repository.listVendorsByCompany(input.tenantId, input.companyUuid);
}

export interface UpdateVendorInput {
  tenantId: bigint;
  userUuid: string;
  vendorUuid: string;
  name?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  paymentTerms?: string | null;
  defaultTaxGroupUuid?: string | null;
  updatedBy?: bigint | null;
}

export async function updateVendor(
  input: UpdateVendorInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.edit);

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor) {
    throw new VendorNotFoundError(input.vendorUuid);
  }

  if (input.name !== undefined && input.name !== vendor.name) {
    const duplicate = await deps.repository.findVendorByName(input.tenantId, vendor.companyUuid, input.name);
    if (duplicate && duplicate.uuid !== vendor.uuid) {
      throw new VendorAlreadyExistsError(vendor.companyUuid, input.name);
    }
  }

  return deps.repository.updateVendor(input.tenantId, vendor.uuid, {
    name: input.name,
    addressLine1: input.addressLine1,
    addressLine2: input.addressLine2,
    city: input.city,
    region: input.region,
    postalCode: input.postalCode,
    countryCode: input.countryCode,
    paymentTerms: input.paymentTerms,
    defaultTaxGroupUuid: input.defaultTaxGroupUuid,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Qualifies/approves a Prospect Vendor into Active status (VEN-003, §54.13). */
export async function qualifyVendor(
  input: { tenantId: bigint; userUuid: string; vendorUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.qualify);

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  if (vendor.status !== VendorStatus.Prospect) {
    throw new InvalidVendorStatusTransitionError(vendor.status, VendorStatus.Active);
  }

  return deps.repository.updateVendor(input.tenantId, vendor.uuid, {
    status: VendorStatus.Active,
    qualifiedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

const ALLOWED_STATUS_TRANSITIONS: Readonly<Record<VendorStatus, readonly VendorStatus[]>> = {
  [VendorStatus.Prospect]: [VendorStatus.Inactive],
  [VendorStatus.Active]: [VendorStatus.OnHold, VendorStatus.Inactive],
  [VendorStatus.OnHold]: [VendorStatus.Active, VendorStatus.Inactive],
  [VendorStatus.Inactive]: [VendorStatus.Active],
};

/** Transitions Vendor lifecycle status (VEN-002 — deactivation instead of deletion). */
export async function updateVendorStatus(
  input: { tenantId: bigint; userUuid: string; vendorUuid: string; status: VendorStatus; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.edit);

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  if (!ALLOWED_STATUS_TRANSITIONS[vendor.status].includes(input.status)) {
    throw new InvalidVendorStatusTransitionError(vendor.status, input.status);
  }

  return deps.repository.updateVendor(input.tenantId, vendor.uuid, {
    status: input.status,
    updatedBy: input.updatedBy ?? null,
  });
}

export interface UpdateVendorBankingInput {
  tenantId: bigint;
  userUuid: string;
  vendorUuid: string;
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankRoutingCode: string;
  markVerified?: boolean;
  updatedBy?: bigint | null;
}

/** Updates Vendor banking details under dedicated restricted permission (§54.18). */
export async function updateVendorBanking(
  input: UpdateVendorBankingInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Vendor> {
  await requireVendorPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, VENDOR_PERMISSIONS.editBanking);

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  if (!input.bankName.trim() || !input.bankAccountName.trim() || !input.bankAccountNumber.trim() || !input.bankRoutingCode.trim()) {
    throw new InvalidVendorBankingError("All banking fields (bank name, account name, account number, routing code) are required.");
  }

  return deps.repository.updateVendor(input.tenantId, vendor.uuid, {
    bankName: input.bankName.trim(),
    bankAccountName: input.bankAccountName.trim(),
    bankAccountNumber: input.bankAccountNumber.trim(),
    bankRoutingCode: input.bankRoutingCode.trim(),
    bankingVerifiedAt: input.markVerified ? deps.clock.now() : null,
    updatedBy: input.updatedBy ?? null,
  });
}
