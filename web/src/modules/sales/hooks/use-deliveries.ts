import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateDeliveryRequestDto, DeliveryResponseDto } from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { salesOrderQueryKey, salesOrdersByCompanyQueryKey } from "./use-sales-orders";

export function deliveriesByCompanyQueryKey(companyUuid?: string) {
  return ["sales", "deliveries", "by-company", companyUuid ?? "none"] as const;
}

export function deliveryQueryKey(deliveryUuid: string) {
  return ["sales", "delivery", deliveryUuid] as const;
}

export function useDeliveriesByCompany(companyUuid: string | null) {
  return useQuery<DeliveryResponseDto[], ApiError>({
    queryKey: deliveriesByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => salesService.listDeliveriesByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useDelivery(deliveryUuid: string | null) {
  return useQuery<DeliveryResponseDto, ApiError>({
    queryKey: deliveryQueryKey(deliveryUuid ?? ""),
    queryFn: () => salesService.getDelivery(deliveryUuid as string),
    enabled: Boolean(deliveryUuid),
  });
}

export function useCreateDelivery(companyUuid: string, salesOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DeliveryResponseDto, ApiError, CreateDeliveryRequestDto>({
    mutationFn: (payload) => salesService.createDelivery(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deliveriesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrderQueryKey(salesOrderUuid) });
    },
  });
}

export function useDispatchDelivery(companyUuid: string, deliveryUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DeliveryResponseDto, ApiError, void>({
    mutationFn: () => salesService.dispatchDelivery(deliveryUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deliveryQueryKey(deliveryUuid) });
      queryClient.invalidateQueries({ queryKey: deliveriesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useMarkDeliveryDelivered(companyUuid: string, deliveryUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DeliveryResponseDto, ApiError, void>({
    mutationFn: () => salesService.markDeliveryDelivered(deliveryUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: deliveryQueryKey(deliveryUuid) });
      queryClient.invalidateQueries({ queryKey: deliveriesByCompanyQueryKey(companyUuid) });
    },
  });
}
