import { z } from "zod";
import { VendorStatus } from "../../../business/purchase-types";

export const vendorUuidParamSchema = z.object({
  vendorUuid: z.string().uuid(),
});

export const listVendorsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const createVendorRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  name: z.string().min(1).max(255),
  addressLine1: z.string().max(255).nullable().optional(),
  addressLine2: z.string().max(255).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  region: z.string().max(120).nullable().optional(),
  postalCode: z.string().max(20).nullable().optional(),
  countryCode: z.string().length(2).nullable().optional(),
  paymentTerms: z.string().max(64).nullable().optional(),
  defaultTaxGroupUuid: z.string().uuid().nullable().optional(),
});

export const updateVendorRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  addressLine1: z.string().max(255).nullable().optional(),
  addressLine2: z.string().max(255).nullable().optional(),
  city: z.string().max(120).nullable().optional(),
  region: z.string().max(120).nullable().optional(),
  postalCode: z.string().max(20).nullable().optional(),
  countryCode: z.string().length(2).nullable().optional(),
  paymentTerms: z.string().max(64).nullable().optional(),
  defaultTaxGroupUuid: z.string().uuid().nullable().optional(),
});

export const updateVendorStatusRequestSchema = z.object({
  status: z.nativeEnum(VendorStatus),
});

export const updateVendorBankingRequestSchema = z.object({
  bankName: z.string().min(1).max(120),
  bankAccountName: z.string().min(1).max(120),
  bankAccountNumber: z.string().min(1).max(64),
  bankRoutingCode: z.string().min(1).max(64),
  markVerified: z.boolean().optional(),
});
