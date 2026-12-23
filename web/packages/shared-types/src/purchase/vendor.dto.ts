// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 54 — Vendor (ADR-017).

export enum VendorStatus {
  Prospect = "PROSPECT",
  Active = "ACTIVE",
  OnHold = "ON_HOLD",
  Inactive = "INACTIVE",
}

export interface VendorResponseDto {
  uuid: string;
  companyUuid: string;
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  region: string | null;
  postalCode: string | null;
  countryCode: string | null;
  paymentTerms: string | null;
  defaultTaxGroupUuid: string | null;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  bankRoutingCode: string | null;
  bankingVerifiedAt: string | null;
  status: VendorStatus;
  qualifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVendorRequestDto {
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
}

export interface UpdateVendorRequestDto {
  name?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  paymentTerms?: string | null;
  defaultTaxGroupUuid?: string | null;
}

export interface UpdateVendorStatusRequestDto {
  status: VendorStatus;
}

export interface UpdateVendorBankingRequestDto {
  bankName: string;
  bankAccountName: string;
  bankAccountNumber: string;
  bankRoutingCode: string;
  markVerified?: boolean;
}
