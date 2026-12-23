import { Vendor, CreateVendorProps, UpdateVendorProps } from "../entities/vendor.entity";
import { PurchaseRequest, CreatePurchaseRequestProps, UpdatePurchaseRequestProps } from "../entities/purchase-request.entity";
import { CreatePurchaseRequestLineProps } from "../entities/purchase-request-line.entity";
import { PurchaseOrder, CreatePurchaseOrderProps, UpdatePurchaseOrderProps } from "../entities/purchase-order.entity";
import { CreatePurchaseOrderLineProps } from "../entities/purchase-order-line.entity";

export type RepositoryTransaction = unknown;

export interface IPurchaseRepository {
  createVendor(tenantId: bigint, props: CreateVendorProps, tx?: RepositoryTransaction): Promise<Vendor>;
  updateVendor(tenantId: bigint, uuid: string, props: UpdateVendorProps, tx?: RepositoryTransaction): Promise<Vendor>;
  findVendorByUuid(tenantId: bigint, uuid: string): Promise<Vendor | null>;
  findVendorByName(tenantId: bigint, companyUuid: string, name: string): Promise<Vendor | null>;
  listVendorsByCompany(tenantId: bigint, companyUuid: string): Promise<Vendor[]>;

  createPurchaseRequest(
    tenantId: bigint,
    props: CreatePurchaseRequestProps,
    lines: CreatePurchaseRequestLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseRequest>;
  updatePurchaseRequest(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseRequestProps,
    lines?: CreatePurchaseRequestLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseRequest>;
  findPurchaseRequestByUuid(tenantId: bigint, uuid: string): Promise<PurchaseRequest | null>;
  findPurchaseRequestById(tenantId: bigint, id: bigint): Promise<PurchaseRequest | null>;
  findPurchaseRequestByNumber(tenantId: bigint, companyUuid: string, requestNumber: string): Promise<PurchaseRequest | null>;
  listPurchaseRequestsByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseRequest[]>;

  createPurchaseOrder(
    tenantId: bigint,
    props: CreatePurchaseOrderProps,
    lines: CreatePurchaseOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseOrder>;
  updatePurchaseOrder(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseOrderProps,
    lines?: CreatePurchaseOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseOrder>;
  findPurchaseOrderByUuid(tenantId: bigint, uuid: string): Promise<PurchaseOrder | null>;
  findPurchaseOrderById(tenantId: bigint, id: bigint): Promise<PurchaseOrder | null>;
  findPurchaseOrderByNumber(tenantId: bigint, companyUuid: string, orderNumber: string): Promise<PurchaseOrder | null>;
  listPurchaseOrdersByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseOrder[]>;
  updatePurchaseOrderLineReceived(
    tenantId: bigint,
    purchaseOrderLineId: bigint,
    quantityReceived: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  updatePurchaseOrderLineInvoiced(
    tenantId: bigint,
    purchaseOrderLineId: bigint,
    quantityInvoiced: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
}
