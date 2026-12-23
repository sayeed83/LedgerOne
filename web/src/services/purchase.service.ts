import type {
  CreatePurchaseOrderDto,
  CreatePurchaseOrderFromRequestDto,
  CreatePurchaseRequestDto,
  CreateVendorRequestDto,
  PurchaseOrderResponseDto,
  PurchaseRequestResponseDto,
  UpdateVendorBankingRequestDto,
  UpdateVendorRequestDto,
  UpdateVendorStatusRequestDto,
  VendorResponseDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// --- Vendors --- (resource-named mount at `/api/v1/vendors`, ADR-017)

export async function listVendorsByCompany(companyUuid: string): Promise<VendorResponseDto[]> {
  const response = await apiClient.get<Envelope<VendorResponseDto[]>>("/vendors", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getVendor(vendorUuid: string): Promise<VendorResponseDto> {
  const response = await apiClient.get<Envelope<VendorResponseDto>>(`/vendors/${vendorUuid}`);
  return response.data.data;
}

export async function createVendor(payload: CreateVendorRequestDto): Promise<VendorResponseDto> {
  const response = await apiClient.post<Envelope<VendorResponseDto>>("/vendors", payload);
  return response.data.data;
}

export async function updateVendor(
  vendorUuid: string,
  payload: UpdateVendorRequestDto,
): Promise<VendorResponseDto> {
  const response = await apiClient.put<Envelope<VendorResponseDto>>(`/vendors/${vendorUuid}`, payload);
  return response.data.data;
}

export async function qualifyVendor(vendorUuid: string): Promise<VendorResponseDto> {
  const response = await apiClient.post<Envelope<VendorResponseDto>>(`/vendors/${vendorUuid}/qualify`);
  return response.data.data;
}

export async function updateVendorStatus(
  vendorUuid: string,
  payload: UpdateVendorStatusRequestDto,
): Promise<VendorResponseDto> {
  const response = await apiClient.put<Envelope<VendorResponseDto>>(`/vendors/${vendorUuid}/status`, payload);
  return response.data.data;
}

export async function updateVendorBanking(
  vendorUuid: string,
  payload: UpdateVendorBankingRequestDto,
): Promise<VendorResponseDto> {
  const response = await apiClient.put<Envelope<VendorResponseDto>>(`/vendors/${vendorUuid}/banking`, payload);
  return response.data.data;
}

// --- Purchase Requests --- (resource-named mount at `/api/v1/purchase-requests`, ADR-018)

export async function listPurchaseRequestsByCompany(companyUuid: string): Promise<PurchaseRequestResponseDto[]> {
  const response = await apiClient.get<Envelope<PurchaseRequestResponseDto[]>>("/purchase-requests", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getPurchaseRequest(purchaseRequestUuid: string): Promise<PurchaseRequestResponseDto> {
  const response = await apiClient.get<Envelope<PurchaseRequestResponseDto>>(`/purchase-requests/${purchaseRequestUuid}`);
  return response.data.data;
}

export async function createPurchaseRequest(payload: CreatePurchaseRequestDto): Promise<PurchaseRequestResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseRequestResponseDto>>("/purchase-requests", payload);
  return response.data.data;
}

export async function submitPurchaseRequest(purchaseRequestUuid: string): Promise<PurchaseRequestResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseRequestResponseDto>>(
    `/purchase-requests/${purchaseRequestUuid}/submit`,
  );
  return response.data.data;
}

export async function approvePurchaseRequest(purchaseRequestUuid: string): Promise<PurchaseRequestResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseRequestResponseDto>>(
    `/purchase-requests/${purchaseRequestUuid}/approve`,
  );
  return response.data.data;
}

export async function rejectPurchaseRequest(
  purchaseRequestUuid: string,
  rejectionReason?: string | null,
): Promise<PurchaseRequestResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseRequestResponseDto>>(
    `/purchase-requests/${purchaseRequestUuid}/reject`,
    { rejectionReason: rejectionReason ?? null },
  );
  return response.data.data;
}

// --- Purchase Orders --- (resource-named mount at `/api/v1/purchase-orders`, ADR-019)

export async function listPurchaseOrdersByCompany(companyUuid: string): Promise<PurchaseOrderResponseDto[]> {
  const response = await apiClient.get<Envelope<PurchaseOrderResponseDto[]>>("/purchase-orders", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getPurchaseOrder(purchaseOrderUuid: string): Promise<PurchaseOrderResponseDto> {
  const response = await apiClient.get<Envelope<PurchaseOrderResponseDto>>(`/purchase-orders/${purchaseOrderUuid}`);
  return response.data.data;
}

export async function createPurchaseOrder(payload: CreatePurchaseOrderDto): Promise<PurchaseOrderResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseOrderResponseDto>>("/purchase-orders", payload);
  return response.data.data;
}

export async function createPurchaseOrderFromRequest(
  payload: CreatePurchaseOrderFromRequestDto,
): Promise<PurchaseOrderResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseOrderResponseDto>>("/purchase-orders/from-request", payload);
  return response.data.data;
}

export async function confirmPurchaseOrder(purchaseOrderUuid: string): Promise<PurchaseOrderResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseOrderResponseDto>>(
    `/purchase-orders/${purchaseOrderUuid}/confirm`,
  );
  return response.data.data;
}

export async function cancelPurchaseOrder(purchaseOrderUuid: string): Promise<PurchaseOrderResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseOrderResponseDto>>(
    `/purchase-orders/${purchaseOrderUuid}/cancel`,
  );
  return response.data.data;
}
