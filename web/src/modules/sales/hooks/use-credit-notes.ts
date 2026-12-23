import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateCreditNoteRequestDto,
  CreditNoteResponseDto,
  PostCreditNoteRequestDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { invoiceQueryKey, invoicesByCompanyQueryKey } from "./use-invoices";

export function creditNotesByCompanyQueryKey(companyUuid?: string, invoiceUuid?: string) {
  return ["sales", "credit-notes", "by-company", companyUuid ?? "none", invoiceUuid ?? "all"] as const;
}

export function creditNoteQueryKey(creditNoteUuid: string) {
  return ["sales", "credit-note", creditNoteUuid] as const;
}

export function useCreditNotesByCompany(companyUuid: string | null, invoiceUuid?: string) {
  return useQuery<CreditNoteResponseDto[], ApiError>({
    queryKey: creditNotesByCompanyQueryKey(companyUuid ?? undefined, invoiceUuid),
    queryFn: () => salesService.listCreditNotesByCompany(companyUuid as string, invoiceUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useCreditNote(creditNoteUuid: string | null) {
  return useQuery<CreditNoteResponseDto, ApiError>({
    queryKey: creditNoteQueryKey(creditNoteUuid ?? ""),
    queryFn: () => salesService.getCreditNote(creditNoteUuid as string),
    enabled: Boolean(creditNoteUuid),
  });
}

export function useCreateCreditNote(companyUuid: string, invoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CreditNoteResponseDto, ApiError, CreateCreditNoteRequestDto>({
    mutationFn: (payload) => salesService.createCreditNote(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales", "credit-notes"] });
      queryClient.invalidateQueries({ queryKey: invoiceQueryKey(invoiceUuid) });
      queryClient.invalidateQueries({ queryKey: invoicesByCompanyQueryKey(companyUuid) });
    },
  });
}

export function usePostCreditNote(companyUuid: string, creditNoteUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CreditNoteResponseDto, ApiError, PostCreditNoteRequestDto>({
    mutationFn: (payload) => salesService.postCreditNote(creditNoteUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: creditNoteQueryKey(creditNoteUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "credit-notes"] });
      queryClient.invalidateQueries({ queryKey: invoicesByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useApplyCreditNote(companyUuid: string, creditNoteUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CreditNoteResponseDto, ApiError, void>({
    mutationFn: () => salesService.applyCreditNote(creditNoteUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: creditNoteQueryKey(creditNoteUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "credit-notes"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoice"] });
      queryClient.invalidateQueries({ queryKey: invoicesByCompanyQueryKey(companyUuid) });
    },
  });
}
