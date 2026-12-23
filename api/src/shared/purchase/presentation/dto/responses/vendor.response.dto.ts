import { z } from "zod";
import { VendorStatus } from "../../../business/purchase-types";

export const vendorResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  name: z.string(),
  addressLine1: z.string().nullable(),
  addressLine2: z.string().nullable(),
  city: z.string().nullable(),
  region: z.string().nullable(),
  postalCode: z.string().nullable(),
  countryCode: z.string().nullable(),
  paymentTerms: z.string().nullable(),
  defaultTaxGroupUuid: z.string().uuid().nullable(),
  bankName: z.string().nullable(),
  bankAccountName: z.string().nullable(),
  bankAccountNumber: z.string().nullable(),
  bankRoutingCode: z.string().nullable(),
  bankingVerifiedAt: z.date().nullable(),
  status: z.nativeEnum(VendorStatus),
  qualifiedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type VendorResponse = z.infer<typeof vendorResponseSchema>;

interface VendorLike {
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
  bankingVerifiedAt: Date | null;
  status: VendorStatus;
  qualifiedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Omits internal `id`/`tenantId`/audit fields (PK-003). */
export function toVendorResponse(vendor: VendorLike): VendorResponse {
  return {
    uuid: vendor.uuid,
    companyUuid: vendor.companyUuid,
    name: vendor.name,
    addressLine1: vendor.addressLine1,
    addressLine2: vendor.addressLine2,
    city: vendor.city,
    region: vendor.region,
    postalCode: vendor.postalCode,
    countryCode: vendor.countryCode,
    paymentTerms: vendor.paymentTerms,
    defaultTaxGroupUuid: vendor.defaultTaxGroupUuid,
    bankName: vendor.bankName,
    bankAccountName: vendor.bankAccountName,
    bankAccountNumber: vendor.bankAccountNumber,
    bankRoutingCode: vendor.bankRoutingCode,
    bankingVerifiedAt: vendor.bankingVerifiedAt,
    status: vendor.status,
    qualifiedAt: vendor.qualifiedAt,
    createdAt: vendor.createdAt,
    updatedAt: vendor.updatedAt,
  };
}
