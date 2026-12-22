import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  AddPriceListLineRequestDto,
  AssignCustomerPriceListRequestDto,
  CreatePriceListRequestDto,
  CustomerResponseDto,
  PriceListLineResponseDto,
  PriceListResponseDto,
  ReplacePriceListLinePriceRequestDto,
  ReplacePriceListLinePriceResponseDto,
  SetPriceListLineEndDateRequestDto,
  UpdatePriceListLineRequestDto,
  UpdatePriceListRequestDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { customerQueryKey } from "./use-customer";
import { customersByCompanyQueryKey, customersQueryKey } from "./use-customers";
import { priceListQueryKey, priceListsByCompanyQueryKey } from "./use-price-lists";

export function useCreatePriceList(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PriceListResponseDto, ApiError, CreatePriceListRequestDto>({
    mutationFn: (payload) => salesService.createPriceList(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdatePriceList(companyUuid: string, priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PriceListResponseDto, ApiError, UpdatePriceListRequestDto>({
    mutationFn: (payload) => salesService.updatePriceList(priceListUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
      queryClient.invalidateQueries({ queryKey: priceListsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useAssignCustomerPriceList(companyUuid: string, customerUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CustomerResponseDto, ApiError, AssignCustomerPriceListRequestDto>({
    mutationFn: (payload) => salesService.assignCustomerPriceList(customerUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: customerQueryKey(customerUuid) });
      queryClient.invalidateQueries({ queryKey: customersQueryKey() });
      queryClient.invalidateQueries({ queryKey: customersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useAddPriceListLine(priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PriceListLineResponseDto, ApiError, AddPriceListLineRequestDto>({
    mutationFn: (payload) => salesService.addPriceListLine(priceListUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
    },
  });
}

export function useUpdatePriceListLine(priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<
    PriceListLineResponseDto,
    ApiError,
    { lineUuid: string; payload: UpdatePriceListLineRequestDto }
  >({
    mutationFn: ({ lineUuid, payload }) => salesService.updatePriceListLine(priceListUuid, lineUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
    },
  });
}

export function useRemovePriceListLine(priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<void, ApiError, string>({
    mutationFn: (lineUuid) => salesService.removePriceListLine(priceListUuid, lineUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
    },
  });
}

export function useSetPriceListLineEndDate(priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<
    PriceListLineResponseDto,
    ApiError,
    { lineUuid: string; payload: SetPriceListLineEndDateRequestDto }
  >({
    mutationFn: ({ lineUuid, payload }) => salesService.setPriceListLineEndDate(priceListUuid, lineUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
    },
  });
}

export function useReplacePriceListLinePrice(priceListUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<
    ReplacePriceListLinePriceResponseDto,
    ApiError,
    { lineUuid: string; payload: ReplacePriceListLinePriceRequestDto }
  >({
    mutationFn: ({ lineUuid, payload }) => salesService.replacePriceListLinePrice(priceListUuid, lineUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: priceListQueryKey(priceListUuid) });
    },
  });
}
