import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateDebitNoteDto,
  DebitNoteResponseDto,
  PostDebitNoteDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";
import { purchaseInvoiceQueryKey, purchaseInvoicesByCompanyQueryKey } from "./use-purchase-invoices";

export function debitNotesByCompanyQueryKey(companyUuid?: string, purchaseInvoiceUuid?: string) {
  return ["purchase", "debit-notes", "by-company", companyUuid ?? "none", purchaseInvoiceUuid ?? "all"] as const;
}

export function debitNoteQueryKey(debitNoteUuid: string) {
  return ["purchase", "debit-note", debitNoteUuid] as const;
}

export function useDebitNotesByCompany(companyUuid: string | null, purchaseInvoiceUuid?: string) {
  return useQuery<DebitNoteResponseDto[], ApiError>({
    queryKey: debitNotesByCompanyQueryKey(companyUuid ?? undefined, purchaseInvoiceUuid),
    queryFn: () => purchaseService.listDebitNotesByCompany(companyUuid as string, purchaseInvoiceUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useDebitNote(debitNoteUuid: string | null) {
  return useQuery<DebitNoteResponseDto, ApiError>({
    queryKey: debitNoteQueryKey(debitNoteUuid ?? ""),
    queryFn: () => purchaseService.getDebitNote(debitNoteUuid as string),
    enabled: Boolean(debitNoteUuid),
  });
}

export function useCreateDebitNote(companyUuid: string, purchaseInvoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DebitNoteResponseDto, ApiError, CreateDebitNoteDto>({
    mutationFn: (payload) => purchaseService.createDebitNote(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: debitNotesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "debit-notes"] });
      queryClient.invalidateQueries({ queryKey: purchaseInvoiceQueryKey(purchaseInvoiceUuid) });
    },
  });
}

export function usePostDebitNote(companyUuid: string, debitNoteUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DebitNoteResponseDto, ApiError, PostDebitNoteDto>({
    mutationFn: (payload) => purchaseService.postDebitNote(debitNoteUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: debitNoteQueryKey(debitNoteUuid) });
      queryClient.invalidateQueries({ queryKey: debitNotesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "debit-notes"] });
    },
  });
}

export function useApplyDebitNote(companyUuid: string, debitNoteUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DebitNoteResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.applyDebitNote(debitNoteUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: debitNoteQueryKey(debitNoteUuid) });
      queryClient.invalidateQueries({ queryKey: debitNotesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "debit-notes"] });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-invoice"] });
      queryClient.invalidateQueries({ queryKey: purchaseInvoicesByCompanyQueryKey(companyUuid) });
    },
  });
}
