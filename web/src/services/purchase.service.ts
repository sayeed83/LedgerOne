import type {
  CreateGoodsReceiptDto,
  CreateDebitNoteDto,
  CreatePurchaseInvoiceDto,
  CreatePurchaseOrderDto,
  CreatePurchaseOrderFromRequestDto,
  CreatePurchaseRequestDto,
  CreatePurchaseReturnDto,
  CreateVendorRequestDto,
  CompletePurchaseReturnDto,
  DebitNoteResponseDto,
  GoodsReceiptResponseDto,
  InspectGoodsReceiptDto,
  PostDebitNoteDto,
  PostPurchaseInvoiceDto,
  PurchaseInvoiceResponseDto,
  PurchaseOrderResponseDto,
  PurchaseRequestResponseDto,
  PurchaseReturnResponseDto,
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

// --- Goods Receipts --- (resource-named mount at `/api/v1/goods-receipts`, ADR-020)

export async function listGoodsReceiptsByCompany(
  companyUuid: string,
  purchaseOrderUuid?: string,
): Promise<GoodsReceiptResponseDto[]> {
  const response = await apiClient.get<Envelope<GoodsReceiptResponseDto[]>>("/goods-receipts", {
    params: purchaseOrderUuid ? { companyUuid, purchaseOrderUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getGoodsReceipt(goodsReceiptUuid: string): Promise<GoodsReceiptResponseDto> {
  const response = await apiClient.get<Envelope<GoodsReceiptResponseDto>>(`/goods-receipts/${goodsReceiptUuid}`);
  return response.data.data;
}

export async function createGoodsReceipt(payload: CreateGoodsReceiptDto): Promise<GoodsReceiptResponseDto> {
  const response = await apiClient.post<Envelope<GoodsReceiptResponseDto>>("/goods-receipts", payload);
  return response.data.data;
}

export async function inspectGoodsReceipt(
  goodsReceiptUuid: string,
  payload: InspectGoodsReceiptDto,
): Promise<GoodsReceiptResponseDto> {
  const response = await apiClient.post<Envelope<GoodsReceiptResponseDto>>(
    `/goods-receipts/${goodsReceiptUuid}/inspect`,
    payload,
  );
  return response.data.data;
}

export async function acceptGoodsReceipt(goodsReceiptUuid: string): Promise<GoodsReceiptResponseDto> {
  const response = await apiClient.post<Envelope<GoodsReceiptResponseDto>>(
    `/goods-receipts/${goodsReceiptUuid}/accept`,
  );
  return response.data.data;
}

// --- Purchase Invoices --- (resource-named mount at `/api/v1/purchase-invoices`, ADR-021)

export async function listPurchaseInvoicesByCompany(
  companyUuid: string,
  purchaseOrderUuid?: string,
): Promise<PurchaseInvoiceResponseDto[]> {
  const response = await apiClient.get<Envelope<PurchaseInvoiceResponseDto[]>>("/purchase-invoices", {
    params: purchaseOrderUuid ? { companyUuid, purchaseOrderUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getPurchaseInvoice(purchaseInvoiceUuid: string): Promise<PurchaseInvoiceResponseDto> {
  const response = await apiClient.get<Envelope<PurchaseInvoiceResponseDto>>(`/purchase-invoices/${purchaseInvoiceUuid}`);
  return response.data.data;
}

export async function createPurchaseInvoice(payload: CreatePurchaseInvoiceDto): Promise<PurchaseInvoiceResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseInvoiceResponseDto>>("/purchase-invoices", payload);
  return response.data.data;
}

export async function matchPurchaseInvoice(purchaseInvoiceUuid: string): Promise<PurchaseInvoiceResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseInvoiceResponseDto>>(
    `/purchase-invoices/${purchaseInvoiceUuid}/match`,
  );
  return response.data.data;
}

export async function postPurchaseInvoice(
  purchaseInvoiceUuid: string,
  payload: PostPurchaseInvoiceDto,
): Promise<PurchaseInvoiceResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseInvoiceResponseDto>>(
    `/purchase-invoices/${purchaseInvoiceUuid}/post`,
    payload,
  );
  return response.data.data;
}

// --- Debit Notes --- (resource-named mount at `/api/v1/debit-notes`, ADR-022)

export async function listDebitNotesByCompany(
  companyUuid: string,
  purchaseInvoiceUuid?: string,
): Promise<DebitNoteResponseDto[]> {
  const response = await apiClient.get<Envelope<DebitNoteResponseDto[]>>("/debit-notes", {
    params: purchaseInvoiceUuid ? { companyUuid, purchaseInvoiceUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getDebitNote(debitNoteUuid: string): Promise<DebitNoteResponseDto> {
  const response = await apiClient.get<Envelope<DebitNoteResponseDto>>(`/debit-notes/${debitNoteUuid}`);
  return response.data.data;
}

export async function createDebitNote(payload: CreateDebitNoteDto): Promise<DebitNoteResponseDto> {
  const response = await apiClient.post<Envelope<DebitNoteResponseDto>>("/debit-notes", payload);
  return response.data.data;
}

export async function postDebitNote(
  debitNoteUuid: string,
  payload: PostDebitNoteDto,
): Promise<DebitNoteResponseDto> {
  const response = await apiClient.post<Envelope<DebitNoteResponseDto>>(
    `/debit-notes/${debitNoteUuid}/post`,
    payload,
  );
  return response.data.data;
}

export async function applyDebitNote(debitNoteUuid: string): Promise<DebitNoteResponseDto> {
  const response = await apiClient.post<Envelope<DebitNoteResponseDto>>(
    `/debit-notes/${debitNoteUuid}/apply`,
  );
  return response.data.data;
}

// --- Purchase Returns --- (resource-named mount at `/api/v1/purchase-returns`, ADR-023)

export async function listPurchaseReturnsByCompany(
  companyUuid: string,
  goodsReceiptUuid?: string,
): Promise<PurchaseReturnResponseDto[]> {
  const response = await apiClient.get<Envelope<PurchaseReturnResponseDto[]>>("/purchase-returns", {
    params: goodsReceiptUuid ? { companyUuid, goodsReceiptUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getPurchaseReturn(purchaseReturnUuid: string): Promise<PurchaseReturnResponseDto> {
  const response = await apiClient.get<Envelope<PurchaseReturnResponseDto>>(`/purchase-returns/${purchaseReturnUuid}`);
  return response.data.data;
}

export async function createPurchaseReturn(payload: CreatePurchaseReturnDto): Promise<PurchaseReturnResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseReturnResponseDto>>("/purchase-returns", payload);
  return response.data.data;
}

export async function shipPurchaseReturn(purchaseReturnUuid: string): Promise<PurchaseReturnResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseReturnResponseDto>>(
    `/purchase-returns/${purchaseReturnUuid}/ship`,
  );
  return response.data.data;
}

export async function completePurchaseReturn(
  purchaseReturnUuid: string,
  payload: CompletePurchaseReturnDto,
): Promise<PurchaseReturnResponseDto> {
  const response = await apiClient.post<Envelope<PurchaseReturnResponseDto>>(
    `/purchase-returns/${purchaseReturnUuid}/complete`,
    payload,
  );
  return response.data.data;
}
