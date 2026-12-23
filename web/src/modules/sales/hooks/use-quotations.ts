import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateQuotationRequestDto,
  QuotationResponseDto,
  UpdateQuotationRequestDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";

export function quotationsByCompanyQueryKey(companyUuid?: string) {
  return ["sales", "quotations", "by-company", companyUuid ?? "none"] as const;
}

export function quotationQueryKey(quotationUuid: string) {
  return ["sales", "quotation", quotationUuid] as const;
}

export function useQuotationsByCompany(companyUuid: string | null) {
  return useQuery<QuotationResponseDto[], ApiError>({
    queryKey: quotationsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => salesService.listQuotationsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useQuotation(quotationUuid: string | null) {
  return useQuery<QuotationResponseDto, ApiError>({
    queryKey: quotationQueryKey(quotationUuid ?? ""),
    queryFn: () => salesService.getQuotation(quotationUuid as string),
    enabled: Boolean(quotationUuid),
  });
}

export function useCreateQuotation(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<QuotationResponseDto, ApiError, CreateQuotationRequestDto>({
    mutationFn: (payload) => salesService.createQuotation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quotationsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdateQuotation(companyUuid: string, quotationUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<QuotationResponseDto, ApiError, UpdateQuotationRequestDto>({
    mutationFn: (payload) => salesService.updateQuotation(quotationUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quotationQueryKey(quotationUuid) });
      queryClient.invalidateQueries({ queryKey: quotationsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useQuotationAction(
  companyUuid: string,
  quotationUuid: string,
  action: "send" | "accept" | "reject" | "expire",
) {
  const queryClient = useQueryClient();
  return useMutation<QuotationResponseDto, ApiError, void>({
    mutationFn: () => {
      if (action === "send") return salesService.sendQuotation(quotationUuid);
      if (action === "accept") return salesService.acceptQuotation(quotationUuid);
      if (action === "reject") return salesService.rejectQuotation(quotationUuid);
      return salesService.expireQuotation(quotationUuid);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: quotationQueryKey(quotationUuid) });
      queryClient.invalidateQueries({ queryKey: quotationsByCompanyQueryKey(companyUuid) });
    },
  });
}
