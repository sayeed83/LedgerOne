// Mirrors api/src/shared/banking/presentation/dto/ for Chapter 63 — Payments (ADR-026).
import type { ReceiptPaymentMethod } from "./receipt.dto";

export enum PaymentStatus {
  Draft = "DRAFT",
  PendingApproval = "PENDING_APPROVAL",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Posted = "POSTED",
}

export enum PaymentRecipientType {
  Vendor = "VENDOR",
  Employee = "EMPLOYEE",
  Other = "OTHER",
}

export interface PaymentAllocationResponseDto {
  uuid: string;
  purchaseInvoiceUuid: string;
  allocatedAmount: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentResponseDto {
  uuid: string;
  companyUuid: string;
  paymentNumber: string;
  paymentDate: string;
  currencyUuid: string;
  recipientType: PaymentRecipientType;
  vendorUuid: string | null;
  employeeUuid: string | null;
  counterAccountUuid: string;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  allowOverdraft: boolean;
  requiresApproval: boolean;
  initiatorUserUuid: string;
  approverUserUuid: string | null;
  rejectionReason: string | null;
  referenceNumber: string | null;
  notes: string | null;
  status: PaymentStatus;
  journalEntryUuid: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  postedAt: string | null;
  reconciledAt: string | null;
  allocations: PaymentAllocationResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePaymentDto {
  bankAccountUuid: string;
  paymentNumber: string;
  paymentDate: string;
  recipientType: PaymentRecipientType;
  vendorUuid?: string | null;
  employeeUuid?: string | null;
  counterAccountUuid: string;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  allowOverdraft?: boolean;
  requiresApproval?: boolean;
  referenceNumber?: string | null;
  notes?: string | null;
  allocations?: {
    purchaseInvoiceUuid: string;
    allocatedAmount: string;
  }[];
}
