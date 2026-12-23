import { Vendor, CreateVendorProps, UpdateVendorProps } from "../entities/vendor.entity";
import { PurchaseRequest, CreatePurchaseRequestProps, UpdatePurchaseRequestProps } from "../entities/purchase-request.entity";
import { CreatePurchaseRequestLineProps } from "../entities/purchase-request-line.entity";
import { PurchaseOrder, CreatePurchaseOrderProps, UpdatePurchaseOrderProps } from "../entities/purchase-order.entity";
import { CreatePurchaseOrderLineProps } from "../entities/purchase-order-line.entity";
import { GoodsReceipt, CreateGoodsReceiptProps, UpdateGoodsReceiptProps } from "../entities/goods-receipt.entity";
import { CreateGoodsReceiptLineProps } from "../entities/goods-receipt-line.entity";
import { PurchaseInvoice, CreatePurchaseInvoiceProps, UpdatePurchaseInvoiceProps } from "../entities/purchase-invoice.entity";
import { CreatePurchaseInvoiceLineProps } from "../entities/purchase-invoice-line.entity";
import { DebitNote, CreateDebitNoteProps, UpdateDebitNoteProps } from "../entities/debit-note.entity";
import { CreateDebitNoteLineProps } from "../entities/debit-note-line.entity";
import { PurchaseReturn, CreatePurchaseReturnProps, UpdatePurchaseReturnProps } from "../entities/purchase-return.entity";
import { CreatePurchaseReturnLineProps } from "../entities/purchase-return-line.entity";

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

  createGoodsReceipt(
    tenantId: bigint,
    props: CreateGoodsReceiptProps,
    lines: CreateGoodsReceiptLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<GoodsReceipt>;
  updateGoodsReceipt(
    tenantId: bigint,
    uuid: string,
    props: UpdateGoodsReceiptProps,
    tx?: RepositoryTransaction,
  ): Promise<GoodsReceipt>;
  updateGoodsReceiptLineInspection(
    tenantId: bigint,
    goodsReceiptLineUuid: string,
    quantityAccepted: string,
    quantityRejected: string,
    inspectionNotes: string | null,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  setGoodsReceiptLineStockMovement(
    tenantId: bigint,
    goodsReceiptLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findGoodsReceiptByUuid(tenantId: bigint, uuid: string): Promise<GoodsReceipt | null>;
  findGoodsReceiptById(tenantId: bigint, id: bigint): Promise<GoodsReceipt | null>;
  findGoodsReceiptByNumber(tenantId: bigint, companyUuid: string, receiptNumber: string): Promise<GoodsReceipt | null>;
  listGoodsReceiptsByCompany(tenantId: bigint, companyUuid: string): Promise<GoodsReceipt[]>;
  listGoodsReceiptsByPurchaseOrder(tenantId: bigint, purchaseOrderId: bigint): Promise<GoodsReceipt[]>;
  findVendorById(tenantId: bigint, id: bigint): Promise<Vendor | null>;

  createPurchaseInvoice(
    tenantId: bigint,
    props: CreatePurchaseInvoiceProps,
    lines: CreatePurchaseInvoiceLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseInvoice>;
  updatePurchaseInvoice(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseInvoiceProps,
    tx?: RepositoryTransaction,
  ): Promise<PurchaseInvoice>;
  findPurchaseInvoiceByUuid(tenantId: bigint, uuid: string): Promise<PurchaseInvoice | null>;
  findPurchaseInvoiceById(tenantId: bigint, id: bigint): Promise<PurchaseInvoice | null>;
  findPurchaseInvoiceByNumber(tenantId: bigint, companyUuid: string, invoiceNumber: string): Promise<PurchaseInvoice | null>;
  listPurchaseInvoicesByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseInvoice[]>;
  listPurchaseInvoicesByPurchaseOrder(tenantId: bigint, purchaseOrderId: bigint): Promise<PurchaseInvoice[]>;

  createDebitNote(
    tenantId: bigint,
    props: CreateDebitNoteProps,
    lines: CreateDebitNoteLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<DebitNote>;
  updateDebitNote(
    tenantId: bigint,
    uuid: string,
    props: UpdateDebitNoteProps,
    tx?: RepositoryTransaction,
  ): Promise<DebitNote>;
  findDebitNoteByUuid(tenantId: bigint, uuid: string): Promise<DebitNote | null>;
  findDebitNoteByNumber(tenantId: bigint, companyUuid: string, debitNoteNumber: string): Promise<DebitNote | null>;
  listDebitNotesByCompany(tenantId: bigint, companyUuid: string): Promise<DebitNote[]>;
  listDebitNotesByPurchaseInvoice(tenantId: bigint, purchaseInvoiceId: bigint): Promise<DebitNote[]>;

  createPurchaseReturn(
    tenantId: bigint,
    props: CreatePurchaseReturnProps,
    lines: CreatePurchaseReturnLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseReturn>;
  updatePurchaseReturn(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseReturnProps,
    tx?: RepositoryTransaction,
  ): Promise<PurchaseReturn>;
  setPurchaseReturnLineStockMovement(
    tenantId: bigint,
    purchaseReturnLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findPurchaseReturnByUuid(tenantId: bigint, uuid: string): Promise<PurchaseReturn | null>;
  findPurchaseReturnByNumber(tenantId: bigint, companyUuid: string, returnNumber: string): Promise<PurchaseReturn | null>;
  listPurchaseReturnsByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseReturn[]>;
  listPurchaseReturnsByGoodsReceipt(tenantId: bigint, goodsReceiptId: bigint): Promise<PurchaseReturn[]>;
}
