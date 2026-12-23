import type {
  AddPriceListLineRequestDto,
  AllocateCollectionRequestDto,
  ArAgingReportDto,
  AssignCustomerPriceListRequestDto,
  CollectionResponseDto,
  CompleteSalesReturnRequestDto,
  ConfirmSalesOrderRequestDto,
  CreateCollectionRequestDto,
  CreateCreditNoteRequestDto,
  CreateCustomerRequestDto,
  CreateDeliveryRequestDto,
  CreateInvoiceRequestDto,
  CreatePriceListRequestDto,
  CreateQuotationRequestDto,
  CreateSalesOrderFromQuotationRequestDto,
  CreateSalesOrderRequestDto,
  CreateSalesReturnRequestDto,
  CreditNoteResponseDto,
  CustomerResponseDto,
  DeliveryResponseDto,
  InspectSalesReturnRequestDto,
  InvoiceResponseDto,
  PostCreditNoteRequestDto,
  PostInvoiceRequestDto,
  PriceListLineResponseDto,
  PriceListResponseDto,
  QuotationResponseDto,
  ReplacePriceListLinePriceRequestDto,
  ReplacePriceListLinePriceResponseDto,
  ResolvePriceListPriceQueryDto,
  SalesOrderResponseDto,
  SalesReturnResponseDto,
  SetPriceListLineEndDateRequestDto,
  UpdateCustomerRequestDto,
  UpdatePriceListLineRequestDto,
  UpdatePriceListRequestDto,
  UpdateQuotationRequestDto,
  UpdateSalesOrderRequestDto,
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

// --- Quotations --- (resource-named mount at `/api/v1/quotations`, ADR-010)

export async function listQuotationsByCompany(companyUuid: string): Promise<QuotationResponseDto[]> {
  const response = await apiClient.get<Envelope<QuotationResponseDto[]>>("/quotations", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getQuotation(quotationUuid: string): Promise<QuotationResponseDto> {
  const response = await apiClient.get<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}`);
  return response.data.data;
}

export async function createQuotation(payload: CreateQuotationRequestDto): Promise<QuotationResponseDto> {
  const response = await apiClient.post<Envelope<QuotationResponseDto>>("/quotations", payload);
  return response.data.data;
}

export async function updateQuotation(
  quotationUuid: string,
  payload: UpdateQuotationRequestDto,
): Promise<QuotationResponseDto> {
  const response = await apiClient.put<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}`, payload);
  return response.data.data;
}

export async function sendQuotation(quotationUuid: string): Promise<QuotationResponseDto> {
  const response = await apiClient.post<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}/send`);
  return response.data.data;
}

export async function acceptQuotation(quotationUuid: string): Promise<QuotationResponseDto> {
  const response = await apiClient.post<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}/accept`);
  return response.data.data;
}

export async function rejectQuotation(quotationUuid: string): Promise<QuotationResponseDto> {
  const response = await apiClient.post<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}/reject`);
  return response.data.data;
}

export async function expireQuotation(quotationUuid: string): Promise<QuotationResponseDto> {
  const response = await apiClient.post<Envelope<QuotationResponseDto>>(`/quotations/${quotationUuid}/expire`);
  return response.data.data;
}

// --- Sales Orders --- (resource-named mount at `/api/v1/sales-orders`, ADR-011)

export async function listSalesOrdersByCompany(companyUuid: string): Promise<SalesOrderResponseDto[]> {
  const response = await apiClient.get<Envelope<SalesOrderResponseDto[]>>("/sales-orders", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getSalesOrder(salesOrderUuid: string): Promise<SalesOrderResponseDto> {
  const response = await apiClient.get<Envelope<SalesOrderResponseDto>>(`/sales-orders/${salesOrderUuid}`);
  return response.data.data;
}

export async function createSalesOrder(payload: CreateSalesOrderRequestDto): Promise<SalesOrderResponseDto> {
  const response = await apiClient.post<Envelope<SalesOrderResponseDto>>("/sales-orders", payload);
  return response.data.data;
}

export async function createSalesOrderFromQuotation(
  payload: CreateSalesOrderFromQuotationRequestDto,
): Promise<SalesOrderResponseDto> {
  const response = await apiClient.post<Envelope<SalesOrderResponseDto>>("/sales-orders/from-quotation", payload);
  return response.data.data;
}

export async function updateSalesOrder(
  salesOrderUuid: string,
  payload: UpdateSalesOrderRequestDto,
): Promise<SalesOrderResponseDto> {
  const response = await apiClient.put<Envelope<SalesOrderResponseDto>>(`/sales-orders/${salesOrderUuid}`, payload);
  return response.data.data;
}

export async function confirmSalesOrder(
  salesOrderUuid: string,
  payload: ConfirmSalesOrderRequestDto = {},
): Promise<SalesOrderResponseDto> {
  const response = await apiClient.post<Envelope<SalesOrderResponseDto>>(
    `/sales-orders/${salesOrderUuid}/confirm`,
    payload,
  );
  return response.data.data;
}

export async function cancelSalesOrder(salesOrderUuid: string): Promise<SalesOrderResponseDto> {
  const response = await apiClient.post<Envelope<SalesOrderResponseDto>>(`/sales-orders/${salesOrderUuid}/cancel`);
  return response.data.data;
}

// --- Deliveries --- (resource-named mount at `/api/v1/deliveries`, ADR-012)

export async function listDeliveriesByCompany(
  companyUuid: string,
  salesOrderUuid?: string,
): Promise<DeliveryResponseDto[]> {
  const response = await apiClient.get<Envelope<DeliveryResponseDto[]>>("/deliveries", {
    params: salesOrderUuid ? { companyUuid, salesOrderUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getDelivery(deliveryUuid: string): Promise<DeliveryResponseDto> {
  const response = await apiClient.get<Envelope<DeliveryResponseDto>>(`/deliveries/${deliveryUuid}`);
  return response.data.data;
}

export async function createDelivery(payload: CreateDeliveryRequestDto): Promise<DeliveryResponseDto> {
  const response = await apiClient.post<Envelope<DeliveryResponseDto>>("/deliveries", payload);
  return response.data.data;
}

export async function dispatchDelivery(deliveryUuid: string): Promise<DeliveryResponseDto> {
  const response = await apiClient.post<Envelope<DeliveryResponseDto>>(`/deliveries/${deliveryUuid}/dispatch`);
  return response.data.data;
}

export async function markDeliveryDelivered(deliveryUuid: string): Promise<DeliveryResponseDto> {
  const response = await apiClient.post<Envelope<DeliveryResponseDto>>(`/deliveries/${deliveryUuid}/deliver`);
  return response.data.data;
}

// --- Invoices --- (resource-named mount at `/api/v1/invoices`, ADR-013)

export async function listInvoicesByCompany(
  companyUuid: string,
  salesOrderUuid?: string,
): Promise<InvoiceResponseDto[]> {
  const response = await apiClient.get<Envelope<InvoiceResponseDto[]>>("/invoices", {
    params: salesOrderUuid ? { companyUuid, salesOrderUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getInvoice(invoiceUuid: string): Promise<InvoiceResponseDto> {
  const response = await apiClient.get<Envelope<InvoiceResponseDto>>(`/invoices/${invoiceUuid}`);
  return response.data.data;
}

export async function createInvoice(payload: CreateInvoiceRequestDto): Promise<InvoiceResponseDto> {
  const response = await apiClient.post<Envelope<InvoiceResponseDto>>("/invoices", payload);
  return response.data.data;
}

export async function postInvoice(
  invoiceUuid: string,
  payload: PostInvoiceRequestDto,
): Promise<InvoiceResponseDto> {
  const response = await apiClient.post<Envelope<InvoiceResponseDto>>(`/invoices/${invoiceUuid}/post`, payload);
  return response.data.data;
}

// --- Credit Notes --- (resource-named mount at `/api/v1/credit-notes`, ADR-014)

export async function listCreditNotesByCompany(
  companyUuid: string,
  invoiceUuid?: string,
): Promise<CreditNoteResponseDto[]> {
  const response = await apiClient.get<Envelope<CreditNoteResponseDto[]>>("/credit-notes", {
    params: invoiceUuid ? { companyUuid, invoiceUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getCreditNote(creditNoteUuid: string): Promise<CreditNoteResponseDto> {
  const response = await apiClient.get<Envelope<CreditNoteResponseDto>>(`/credit-notes/${creditNoteUuid}`);
  return response.data.data;
}

export async function createCreditNote(payload: CreateCreditNoteRequestDto): Promise<CreditNoteResponseDto> {
  const response = await apiClient.post<Envelope<CreditNoteResponseDto>>("/credit-notes", payload);
  return response.data.data;
}

export async function postCreditNote(
  creditNoteUuid: string,
  payload: PostCreditNoteRequestDto,
): Promise<CreditNoteResponseDto> {
  const response = await apiClient.post<Envelope<CreditNoteResponseDto>>(
    `/credit-notes/${creditNoteUuid}/post`,
    payload,
  );
  return response.data.data;
}

export async function applyCreditNote(creditNoteUuid: string): Promise<CreditNoteResponseDto> {
  const response = await apiClient.post<Envelope<CreditNoteResponseDto>>(`/credit-notes/${creditNoteUuid}/apply`);
  return response.data.data;
}

// --- Sales Returns --- (resource-named mount at `/api/v1/sales-returns`, ADR-015)

export async function listSalesReturnsByCompany(
  companyUuid: string,
  invoiceUuid?: string,
): Promise<SalesReturnResponseDto[]> {
  const response = await apiClient.get<Envelope<SalesReturnResponseDto[]>>("/sales-returns", {
    params: invoiceUuid ? { companyUuid, invoiceUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getSalesReturn(salesReturnUuid: string): Promise<SalesReturnResponseDto> {
  const response = await apiClient.get<Envelope<SalesReturnResponseDto>>(`/sales-returns/${salesReturnUuid}`);
  return response.data.data;
}

export async function createSalesReturn(payload: CreateSalesReturnRequestDto): Promise<SalesReturnResponseDto> {
  const response = await apiClient.post<Envelope<SalesReturnResponseDto>>("/sales-returns", payload);
  return response.data.data;
}

export async function approveSalesReturn(salesReturnUuid: string): Promise<SalesReturnResponseDto> {
  const response = await apiClient.post<Envelope<SalesReturnResponseDto>>(`/sales-returns/${salesReturnUuid}/approve`);
  return response.data.data;
}

export async function receiveSalesReturn(salesReturnUuid: string): Promise<SalesReturnResponseDto> {
  const response = await apiClient.post<Envelope<SalesReturnResponseDto>>(`/sales-returns/${salesReturnUuid}/receive`);
  return response.data.data;
}

export async function inspectSalesReturn(
  salesReturnUuid: string,
  payload: InspectSalesReturnRequestDto,
): Promise<SalesReturnResponseDto> {
  const response = await apiClient.post<Envelope<SalesReturnResponseDto>>(
    `/sales-returns/${salesReturnUuid}/inspect`,
    payload,
  );
  return response.data.data;
}

export async function completeSalesReturn(
  salesReturnUuid: string,
  payload: CompleteSalesReturnRequestDto,
): Promise<SalesReturnResponseDto> {
  const response = await apiClient.post<Envelope<SalesReturnResponseDto>>(
    `/sales-returns/${salesReturnUuid}/complete`,
    payload,
  );
  return response.data.data;
}

// --- Collections --- (resource-named mount at `/api/v1/collections`, ADR-016)

export async function listCollectionsByCompany(
  companyUuid: string,
  customerUuid?: string,
): Promise<CollectionResponseDto[]> {
  const response = await apiClient.get<Envelope<CollectionResponseDto[]>>("/collections", {
    params: customerUuid ? { companyUuid, customerUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getCollection(collectionUuid: string): Promise<CollectionResponseDto> {
  const response = await apiClient.get<Envelope<CollectionResponseDto>>(`/collections/${collectionUuid}`);
  return response.data.data;
}

export async function createCollection(payload: CreateCollectionRequestDto): Promise<CollectionResponseDto> {
  const response = await apiClient.post<Envelope<CollectionResponseDto>>("/collections", payload);
  return response.data.data;
}

export async function allocateCollection(
  collectionUuid: string,
  payload: AllocateCollectionRequestDto,
): Promise<CollectionResponseDto> {
  const response = await apiClient.post<Envelope<CollectionResponseDto>>(
    `/collections/${collectionUuid}/allocations`,
    payload,
  );
  return response.data.data;
}

export async function getArAging(companyUuid: string, asOfDate: string): Promise<ArAgingReportDto> {
  const response = await apiClient.get<Envelope<ArAgingReportDto>>("/collections/ar-aging", {
    params: { companyUuid, asOfDate },
  });
  return response.data.data;
}
