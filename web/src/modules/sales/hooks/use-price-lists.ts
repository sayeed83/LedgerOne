import { useQuery } from "@tanstack/react-query";
import type {
  PriceListLineResponseDto,
  PriceListResponseDto,
  ResolvePriceListPriceQueryDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";

export function priceListsByCompanyQueryKey(companyUuid?: string) {
  return ["sales", "price-lists", "by-company", companyUuid ?? "none"] as const;
}

export function priceListQueryKey(priceListUuid: string) {
  return ["sales", "price-list", priceListUuid] as const;
}

export function priceListLinesQueryKey(priceListUuid: string, productUuid?: string) {
  return ["sales", "price-list", priceListUuid, "lines", productUuid ?? "all"] as const;
}

export function usePriceListsByCompany(companyUuid: string | null) {
  return useQuery<PriceListResponseDto[], ApiError>({
    queryKey: priceListsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => salesService.listPriceListsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function usePriceList(priceListUuid: string | null) {
  return useQuery<PriceListResponseDto, ApiError>({
    queryKey: priceListQueryKey(priceListUuid ?? ""),
    queryFn: () => salesService.getPriceList(priceListUuid as string),
    enabled: Boolean(priceListUuid),
  });
}

export function usePriceListLines(priceListUuid: string | null, productUuid?: string) {
  return useQuery<PriceListLineResponseDto[], ApiError>({
    queryKey: priceListLinesQueryKey(priceListUuid ?? "", productUuid),
    queryFn: () => salesService.listPriceListLines(priceListUuid as string, productUuid),
    enabled: Boolean(priceListUuid),
  });
}

export function useResolvePriceListPrice(
  priceListUuid: string | null,
  query: ResolvePriceListPriceQueryDto | null,
) {
  return useQuery<PriceListLineResponseDto | null, ApiError>({
    queryKey: ["sales", "price-list", priceListUuid ?? "", "resolve", query],
    queryFn: () => salesService.resolvePriceListPrice(priceListUuid as string, query as ResolvePriceListPriceQueryDto),
    enabled: Boolean(priceListUuid && query),
  });
}
