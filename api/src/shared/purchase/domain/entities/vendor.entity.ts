import { VendorStatus } from "../enums/vendor-status.enum";

/** Domain entity for a Vendor (00_BUSINESS_RULES.md Ch.54, ADR-017). */
export class Vendor {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly name: string,
    public readonly addressLine1: string | null,
    public readonly addressLine2: string | null,
    public readonly city: string | null,
    public readonly region: string | null,
    public readonly postalCode: string | null,
    public readonly countryCode: string | null,
    public readonly paymentTerms: string | null,
    public readonly defaultTaxGroupUuid: string | null,
    public readonly bankName: string | null,
    public readonly bankAccountName: string | null,
    public readonly bankAccountNumber: string | null,
    public readonly bankRoutingCode: string | null,
    public readonly bankingVerifiedAt: Date | null,
    public readonly status: VendorStatus,
    public readonly qualifiedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateVendorProps {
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

export interface UpdateVendorProps {
  name?: string;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  countryCode?: string | null;
  paymentTerms?: string | null;
  defaultTaxGroupUuid?: string | null;
  bankName?: string | null;
  bankAccountName?: string | null;
  bankAccountNumber?: string | null;
  bankRoutingCode?: string | null;
  bankingVerifiedAt?: Date | null;
  status?: VendorStatus;
  qualifiedAt?: Date | null;
  updatedBy?: bigint | null;
}
