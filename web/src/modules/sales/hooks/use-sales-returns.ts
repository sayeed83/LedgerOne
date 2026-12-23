import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CompleteSalesReturnRequestDto,
  CreateSalesReturnRequestDto,
  InspectSalesReturnRequestDto,
  SalesReturnResponseDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { invoiceQueryKey } from "./use-invoices";

export function salesReturnsByCompanyQueryKey(companyUuid?: string, invoiceUuid?: string) {
  return ["sales", "sales-returns", "by-company", companyUuid ?? "none", invoiceUuid ?? "all"] as const;
}

export function salesReturnQueryKey(salesReturnUuid: string) {
  return ["sales", "sales-return", salesReturnUuid] as const;
}

export function useSalesReturnsByCompany(companyUuid: string | null, invoiceUuid?: string) {
  return useQuery<SalesReturnResponseDto[], ApiError>({
    queryKey: salesReturnsByCompanyQueryKey(companyUuid ?? undefined, invoiceUuid),
    queryFn: () => salesService.listSalesReturnsByCompany(companyUuid as string, invoiceUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useSalesReturn(salesReturnUuid: string | null) {
  return useQuery<SalesReturnResponseDto, ApiError>({
    queryKey: salesReturnQueryKey(salesReturnUuid ?? ""),
    queryFn: () => salesService.getSalesReturn(salesReturnUuid as string),
    enabled: Boolean(salesReturnUuid),
  });
}

export function useCreateSalesReturn(companyUuid: string, invoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesReturnResponseDto, ApiError, CreateSalesReturnRequestDto>({
    mutationFn: (payload) => salesService.createSalesReturn(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales", "sales-returns"] });
      queryClient.invalidateQueries({ queryKey: invoiceQueryKey(invoiceUuid) });
      queryClient.invalidateQueries({ queryKey: salesReturnsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useApproveSalesReturn(salesReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesReturnResponseDto, ApiError, void>({
    mutationFn: () => salesService.approveSalesReturn(salesReturnUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKey(salesReturnUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "sales-returns"] });
    },
  });
}

export function useReceiveSalesReturn(salesReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesReturnResponseDto, ApiError, void>({
    mutationFn: () => salesService.receiveSalesReturn(salesReturnUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKey(salesReturnUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "sales-returns"] });
    },
  });
}

export function useInspectSalesReturn(salesReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesReturnResponseDto, ApiError, InspectSalesReturnRequestDto>({
    mutationFn: (payload) => salesService.inspectSalesReturn(salesReturnUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKey(salesReturnUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "sales-returns"] });
    },
  });
}

export function useCompleteSalesReturn(salesReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesReturnResponseDto, ApiError, CompleteSalesReturnRequestDto>({
    mutationFn: (payload) => salesService.completeSalesReturn(salesReturnUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesReturnQueryKey(salesReturnUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "sales-returns"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "credit-notes"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoice"] });
    },
  });
}
