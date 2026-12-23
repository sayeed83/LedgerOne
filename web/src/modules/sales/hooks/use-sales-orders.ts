import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConfirmSalesOrderRequestDto,
  CreateSalesOrderFromQuotationRequestDto,
  CreateSalesOrderRequestDto,
  SalesOrderResponseDto,
  UpdateSalesOrderRequestDto,
  WarehouseResponseDto,
} from "@ledgerone/shared-types";
import * as inventoryService from "@/services/inventory.service";
import * as organizationService from "@/services/organization.service";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { useCurrentTenant } from "@/hooks/use-current-tenant";
import { quotationQueryKey, quotationsByCompanyQueryKey } from "./use-quotations";

export function salesOrdersByCompanyQueryKey(companyUuid?: string) {
  return ["sales", "sales-orders", "by-company", companyUuid ?? "none"] as const;
}

export function salesOrderQueryKey(salesOrderUuid: string) {
  return ["sales", "sales-order", salesOrderUuid] as const;
}

export function useSalesOrdersByCompany(companyUuid: string | null) {
  return useQuery<SalesOrderResponseDto[], ApiError>({
    queryKey: salesOrdersByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => salesService.listSalesOrdersByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useSalesOrder(salesOrderUuid: string | null) {
  return useQuery<SalesOrderResponseDto, ApiError>({
    queryKey: salesOrderQueryKey(salesOrderUuid ?? ""),
    queryFn: () => salesService.getSalesOrder(salesOrderUuid as string),
    enabled: Boolean(salesOrderUuid),
  });
}

export function useCompanyWarehouses(companyUuid: string | null) {
  const { tenantUuid } = useCurrentTenant();
  return useQuery<WarehouseResponseDto[], ApiError>({
    queryKey: ["inventory", "warehouses", "by-company", tenantUuid ?? "none", companyUuid ?? "none"],
    enabled: Boolean(tenantUuid && companyUuid),
    queryFn: async () => {
      const branches = await organizationService.listBranchesByCompany(tenantUuid as string, companyUuid as string);
      const lists = await Promise.all(branches.map((branch) => inventoryService.listWarehousesByBranch(branch.uuid)));
      return lists.flat();
    },
  });
}

export function useCreateSalesOrder(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesOrderResponseDto, ApiError, CreateSalesOrderRequestDto>({
    mutationFn: (payload) => salesService.createSalesOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useConvertQuotationToSalesOrder(companyUuid: string, quotationUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesOrderResponseDto, ApiError, CreateSalesOrderFromQuotationRequestDto>({
    mutationFn: (payload) => salesService.createSalesOrderFromQuotation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: quotationQueryKey(quotationUuid) });
      queryClient.invalidateQueries({ queryKey: quotationsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdateSalesOrder(companyUuid: string, salesOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesOrderResponseDto, ApiError, UpdateSalesOrderRequestDto>({
    mutationFn: (payload) => salesService.updateSalesOrder(salesOrderUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrderQueryKey(salesOrderUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useConfirmSalesOrder(companyUuid: string, salesOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesOrderResponseDto, ApiError, ConfirmSalesOrderRequestDto | undefined>({
    mutationFn: (payload) => salesService.confirmSalesOrder(salesOrderUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrderQueryKey(salesOrderUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useCancelSalesOrder(companyUuid: string, salesOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<SalesOrderResponseDto, ApiError, void>({
    mutationFn: () => salesService.cancelSalesOrder(salesOrderUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: salesOrderQueryKey(salesOrderUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}
