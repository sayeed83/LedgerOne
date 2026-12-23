import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AllocateCollectionRequestDto,
  ArAgingReportDto,
  CollectionResponseDto,
  CreateCollectionRequestDto,
} from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";

export function collectionsByCompanyQueryKey(companyUuid?: string, customerUuid?: string) {
  return ["sales", "collections", "by-company", companyUuid ?? "none", customerUuid ?? "all"] as const;
}

export function collectionQueryKey(collectionUuid: string) {
  return ["sales", "collection", collectionUuid] as const;
}

export function arAgingQueryKey(companyUuid?: string, asOfDate?: string) {
  return ["sales", "collections", "ar-aging", companyUuid ?? "none", asOfDate ?? "today"] as const;
}

export function useCollectionsByCompany(companyUuid: string | null, customerUuid?: string) {
  return useQuery<CollectionResponseDto[], ApiError>({
    queryKey: collectionsByCompanyQueryKey(companyUuid ?? undefined, customerUuid),
    queryFn: () => salesService.listCollectionsByCompany(companyUuid as string, customerUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useCollection(collectionUuid: string | null) {
  return useQuery<CollectionResponseDto, ApiError>({
    queryKey: collectionQueryKey(collectionUuid ?? ""),
    queryFn: () => salesService.getCollection(collectionUuid as string),
    enabled: Boolean(collectionUuid),
  });
}

export function useArAging(companyUuid: string | null, asOfDate: string) {
  return useQuery<ArAgingReportDto, ApiError>({
    queryKey: arAgingQueryKey(companyUuid ?? undefined, asOfDate),
    queryFn: () => salesService.getArAging(companyUuid as string, asOfDate),
    enabled: Boolean(companyUuid && asOfDate),
  });
}

export function useCreateCollection(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CollectionResponseDto, ApiError, CreateCollectionRequestDto>({
    mutationFn: (payload) => salesService.createCollection(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sales", "collections"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoice"] });
      queryClient.invalidateQueries({ queryKey: collectionsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useAllocateCollection(collectionUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CollectionResponseDto, ApiError, AllocateCollectionRequestDto>({
    mutationFn: (payload) => salesService.allocateCollection(collectionUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: collectionQueryKey(collectionUuid) });
      queryClient.invalidateQueries({ queryKey: ["sales", "collections"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoices"] });
      queryClient.invalidateQueries({ queryKey: ["sales", "invoice"] });
    },
  });
}
