import type {
  AddPriceListLineRequestDto,
  AssignCustomerPriceListRequestDto,
  CreateCustomerRequestDto,
  CreatePriceListRequestDto,
  CustomerResponseDto,
  PriceListLineResponseDto,
  PriceListResponseDto,
  ReplacePriceListLinePriceRequestDto,
  ReplacePriceListLinePriceResponseDto,
  ResolvePriceListPriceQueryDto,
  SetPriceListLineEndDateRequestDto,
  UpdateCustomerRequestDto,
  UpdatePriceListLineRequestDto,
  UpdatePriceListRequestDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// FLD-004/API-002/ARCH-003: the sole API wrapper for the Sales module.
// API-004: the active tenant is derived from the JWT by
// `current-tenant.middleware.ts` server-side — no `X-Tenant-Id` header is
// set by this file, mirroring inventory.service.ts's identical reasoning.
// `companyUuid` below is a legitimate request field (which Company a
// Customer belongs to), not the tenant-context concept API-004 forbids
// passing explicitly.
//
// Sales' backend router is mounted at `/api/v1/customers` directly
// (resource-named, not `/api/v1/sales`) — see module-registry.ts's own
// comment — so every path below is relative to `/customers`, not `/sales`.

// --- Customer ---

export async function listCustomers(): Promise<CustomerResponseDto[]> {
  const response = await apiClient.get<Envelope<CustomerResponseDto[]>>("/customers");
  return response.data.data;
}

export async function listCustomersByCompany(companyUuid: string): Promise<CustomerResponseDto[]> {
  const response = await apiClient.get<Envelope<CustomerResponseDto[]>>("/customers/by-company", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getCustomer(customerUuid: string): Promise<CustomerResponseDto> {
  const response = await apiClient.get<Envelope<CustomerResponseDto>>(`/customers/${customerUuid}`);
  return response.data.data;
}

export async function createCustomer(payload: CreateCustomerRequestDto): Promise<CustomerResponseDto> {
  const response = await apiClient.post<Envelope<CustomerResponseDto>>("/customers", payload);
  return response.data.data;
}

export async function updateCustomer(
  customerUuid: string,
  payload: UpdateCustomerRequestDto,
): Promise<CustomerResponseDto> {
  const response = await apiClient.put<Envelope<CustomerResponseDto>>(`/customers/${customerUuid}`, payload);
  return response.data.data;
}

export async function assignCustomerPriceList(
  customerUuid: string,
  payload: AssignCustomerPriceListRequestDto,
): Promise<CustomerResponseDto> {
  const response = await apiClient.put<Envelope<CustomerResponseDto>>(
    `/customers/${customerUuid}/price-list`,
    payload,
  );
  return response.data.data;
}

// --- Price Lists --- (resource-named mount at `/api/v1/price-lists`)

export async function listPriceListsByCompany(companyUuid: string): Promise<PriceListResponseDto[]> {
  const response = await apiClient.get<Envelope<PriceListResponseDto[]>>("/price-lists", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getPriceList(priceListUuid: string): Promise<PriceListResponseDto> {
  const response = await apiClient.get<Envelope<PriceListResponseDto>>(`/price-lists/${priceListUuid}`);
  return response.data.data;
}

export async function createPriceList(payload: CreatePriceListRequestDto): Promise<PriceListResponseDto> {
  const response = await apiClient.post<Envelope<PriceListResponseDto>>("/price-lists", payload);
  return response.data.data;
}

export async function updatePriceList(
  priceListUuid: string,
  payload: UpdatePriceListRequestDto,
): Promise<PriceListResponseDto> {
  const response = await apiClient.put<Envelope<PriceListResponseDto>>(`/price-lists/${priceListUuid}`, payload);
  return response.data.data;
}

export async function listPriceListLines(
  priceListUuid: string,
  productUuid?: string,
): Promise<PriceListLineResponseDto[]> {
  const response = await apiClient.get<Envelope<PriceListLineResponseDto[]>>(`/price-lists/${priceListUuid}/lines`, {
    params: productUuid ? { productUuid } : undefined,
  });
  return response.data.data;
}

export async function addPriceListLine(
  priceListUuid: string,
  payload: AddPriceListLineRequestDto,
): Promise<PriceListLineResponseDto> {
  const response = await apiClient.post<Envelope<PriceListLineResponseDto>>(
    `/price-lists/${priceListUuid}/lines`,
    payload,
  );
  return response.data.data;
}

export async function updatePriceListLine(
  priceListUuid: string,
  lineUuid: string,
  payload: UpdatePriceListLineRequestDto,
): Promise<PriceListLineResponseDto> {
  const response = await apiClient.put<Envelope<PriceListLineResponseDto>>(
    `/price-lists/${priceListUuid}/lines/${lineUuid}`,
    payload,
  );
  return response.data.data;
}

export async function removePriceListLine(priceListUuid: string, lineUuid: string): Promise<void> {
  await apiClient.delete(`/price-lists/${priceListUuid}/lines/${lineUuid}`);
}

export async function setPriceListLineEndDate(
  priceListUuid: string,
  lineUuid: string,
  payload: SetPriceListLineEndDateRequestDto,
): Promise<PriceListLineResponseDto> {
  const response = await apiClient.put<Envelope<PriceListLineResponseDto>>(
    `/price-lists/${priceListUuid}/lines/${lineUuid}/end-date`,
    payload,
  );
  return response.data.data;
}

export async function replacePriceListLinePrice(
  priceListUuid: string,
  lineUuid: string,
  payload: ReplacePriceListLinePriceRequestDto,
): Promise<ReplacePriceListLinePriceResponseDto> {
  const response = await apiClient.post<Envelope<ReplacePriceListLinePriceResponseDto>>(
    `/price-lists/${priceListUuid}/lines/${lineUuid}/replace`,
    payload,
  );
  return response.data.data;
}

export async function resolvePriceListPrice(
  priceListUuid: string,
  query: ResolvePriceListPriceQueryDto,
): Promise<PriceListLineResponseDto | null> {
  const response = await apiClient.get<Envelope<PriceListLineResponseDto | null>>(
    `/price-lists/${priceListUuid}/resolve`,
    { params: query },
  );
  return response.data.data;
}
