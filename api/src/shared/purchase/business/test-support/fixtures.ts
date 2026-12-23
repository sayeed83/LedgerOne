import type { IAccountingJournalPostingContract } from "../../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../../inventory/module.manifest";
import { Vendor } from "../../domain/entities/vendor.entity";
import { VendorStatus } from "../../domain/enums/vendor-status.enum";
import { PurchaseRequest } from "../../domain/entities/purchase-request.entity";
import { PurchaseRequestLine } from "../../domain/entities/purchase-request-line.entity";
import { PurchaseRequestStatus } from "../../domain/enums/purchase-request-status.enum";
import { PurchaseOrder } from "../../domain/entities/purchase-order.entity";
import { PurchaseOrderLine } from "../../domain/entities/purchase-order-line.entity";
import { PurchaseOrderStatus } from "../../domain/enums/purchase-order-status.enum";
import { GoodsReceipt } from "../../domain/entities/goods-receipt.entity";
import { GoodsReceiptLine } from "../../domain/entities/goods-receipt-line.entity";
import { GoodsReceiptStatus } from "../../domain/enums/goods-receipt-status.enum";
import { PurchaseInvoice } from "../../domain/entities/purchase-invoice.entity";
import { PurchaseInvoiceLine } from "../../domain/entities/purchase-invoice-line.entity";
import { PurchaseInvoiceStatus } from "../../domain/enums/purchase-invoice-status.enum";
import { DebitNote } from "../../domain/entities/debit-note.entity";
import { DebitNoteLine } from "../../domain/entities/debit-note-line.entity";
import { DebitNoteReason } from "../../domain/enums/debit-note-reason.enum";
import { DebitNoteStatus } from "../../domain/enums/debit-note-status.enum";
import { PurchaseReturn } from "../../domain/entities/purchase-return.entity";
import { PurchaseReturnLine } from "../../domain/entities/purchase-return-line.entity";
import { PurchaseReturnReason } from "../../domain/enums/purchase-return-reason.enum";
import { PurchaseReturnStatus } from "../../domain/enums/purchase-return-status.enum";
import { IClock } from "../../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../../domain/interfaces/transaction-runner.interface";

export const ACTOR_USER_UUID = "00000000-0000-0000-0000-000000000077";

export function createFakeClock(now: Date = new Date("2027-03-01T00:00:00.000Z")): jest.Mocked<IClock> {
  return { now: jest.fn(() => now) };
}

export function createFakeAuthorizationPermissionCheckContract(
  grantedKeys?: readonly string[],
): jest.Mocked<IAuthorizationPermissionCheckContract> {
  return {
    hasPermission: jest.fn(async ({ permissionKey }) => grantedKeys === undefined || grantedKeys.includes(permissionKey)),
  };
}

export function createFakeTransactionRunner(): jest.Mocked<ITransactionRunner> {
  return {
    run: jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn("fake-tx")),
  } as unknown as jest.Mocked<ITransactionRunner>;
}

export function createFakeInventoryStockReservationContract(): jest.Mocked<IInventoryStockReservationContract> {
  return {
    reserveStock: jest.fn(async (_input) => ({ ok: true as const })),
    releaseStock: jest.fn(async (_input) => ({ ok: true as const })),
    issueReservedStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000000999",
    })),
    issueStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000002699",
    })),
    receiveReturnedStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000001001",
    })),
    receiveStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000002399",
    })),
  };
}

export function createFakeAccountingJournalPostingContract(): jest.Mocked<IAccountingJournalPostingContract> {
  return {
    createAndPostJournalEntry: jest.fn(async (_input) => ({
      ok: true as const,
      journalEntryUuid: "00000000-0000-0000-0000-000000002499",
    })),
  };
}

export function createFakePurchaseRepository(): jest.Mocked<IPurchaseRepository> {
  return {
    createVendor: jest.fn(),
    updateVendor: jest.fn(),
    findVendorByUuid: jest.fn(),
    findVendorById: jest.fn(),
    findVendorByName: jest.fn(),
    listVendorsByCompany: jest.fn(),
    createPurchaseRequest: jest.fn(),
    updatePurchaseRequest: jest.fn(),
    findPurchaseRequestByUuid: jest.fn(),
    findPurchaseRequestById: jest.fn(),
    findPurchaseRequestByNumber: jest.fn(),
    listPurchaseRequestsByCompany: jest.fn(),
    createPurchaseOrder: jest.fn(),
    updatePurchaseOrder: jest.fn(),
    findPurchaseOrderByUuid: jest.fn(),
    findPurchaseOrderById: jest.fn(),
    findPurchaseOrderByNumber: jest.fn(),
    listPurchaseOrdersByCompany: jest.fn(),
    updatePurchaseOrderLineReceived: jest.fn(),
    updatePurchaseOrderLineInvoiced: jest.fn(),
    createGoodsReceipt: jest.fn(),
    updateGoodsReceipt: jest.fn(),
    updateGoodsReceiptLineInspection: jest.fn(),
    setGoodsReceiptLineStockMovement: jest.fn(),
    findGoodsReceiptByUuid: jest.fn(),
    findGoodsReceiptById: jest.fn(),
    findGoodsReceiptByNumber: jest.fn(),
    listGoodsReceiptsByCompany: jest.fn(),
    listGoodsReceiptsByPurchaseOrder: jest.fn(),
    createPurchaseInvoice: jest.fn(),
    updatePurchaseInvoice: jest.fn(),
    findPurchaseInvoiceByUuid: jest.fn(),
    findPurchaseInvoiceById: jest.fn(),
    findPurchaseInvoiceByNumber: jest.fn(),
    listPurchaseInvoicesByCompany: jest.fn(),
    listPurchaseInvoicesByPurchaseOrder: jest.fn(),
    createDebitNote: jest.fn(),
    updateDebitNote: jest.fn(),
    findDebitNoteByUuid: jest.fn(),
    findDebitNoteByNumber: jest.fn(),
    listDebitNotesByCompany: jest.fn(),
    listDebitNotesByPurchaseInvoice: jest.fn(),
    createPurchaseReturn: jest.fn(),
    updatePurchaseReturn: jest.fn(),
    setPurchaseReturnLineStockMovement: jest.fn(),
    findPurchaseReturnByUuid: jest.fn(),
    findPurchaseReturnByNumber: jest.fn(),
    listPurchaseReturnsByCompany: jest.fn(),
    listPurchaseReturnsByGoodsReceipt: jest.fn(),
  };
}

export function createPurchaseDeps(grantedKeys?: readonly string[]) {
  return {
    repository: createFakePurchaseRepository(),
    transactionRunner: createFakeTransactionRunner(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
    inventoryStockReservation: createFakeInventoryStockReservationContract(),
    accountingJournalPosting: createFakeAccountingJournalPostingContract(),
    clock: createFakeClock(),
  };
}

export function buildVendor(overrides: Partial<Vendor> = {}): Vendor {
  const base = new Vendor(
    1n,
    "00000000-0000-0000-0000-000000002001",
    1n,
    "00000000-0000-0000-0000-000000000100",
    "Global Steel Supplies",
    "100 Industrial Way",
    null,
    "Pune",
    "MH",
    "411001",
    "IN",
    "Net-45",
    null,
    null,
    null,
    null,
    null,
    null,
    VendorStatus.Prospect,
    null,
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Vendor.prototype), base, overrides) as Vendor;
}

export const APPROVER_USER_UUID = "00000000-0000-0000-0000-000000000088";

export function buildPurchaseRequestLine(overrides: Partial<PurchaseRequestLine> = {}): PurchaseRequestLine {
  const base = new PurchaseRequestLine(
    11n,
    "00000000-0000-0000-0000-000000002111",
    1n,
    10n,
    "00000000-0000-0000-0000-000000000500",
    "Steel Bolt M8x40",
    "500.000000",
    "0.0500",
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseRequestLine.prototype), base, overrides) as PurchaseRequestLine;
}

export function buildPurchaseRequest(overrides: Partial<PurchaseRequest> = {}): PurchaseRequest {
  const base = new PurchaseRequest(
    10n,
    "00000000-0000-0000-0000-000000002110",
    1n,
    "00000000-0000-0000-0000-000000000100",
    null,
    ACTOR_USER_UUID,
    null,
    "PRQ-2027-001",
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-15T00:00:00.000Z"),
    PurchaseRequestStatus.Draft,
    "Reorder replenishment",
    null,
    null,
    null,
    [buildPurchaseRequestLine()],
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseRequest.prototype), base, overrides) as PurchaseRequest;
}

export function buildPurchaseOrderLine(overrides: Partial<PurchaseOrderLine> = {}): PurchaseOrderLine {
  const base = new PurchaseOrderLine(
    21n,
    "00000000-0000-0000-0000-000000002211",
    1n,
    20n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "500.000000",
    "0.000000",
    "0.000000",
    "0.0500",
    "Steel Bolt M8x40",
    new Date("2027-03-02T00:00:00.000Z"),
    new Date("2027-03-02T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseOrderLine.prototype), base, overrides) as PurchaseOrderLine;
}

export function buildPurchaseOrder(overrides: Partial<PurchaseOrder> = {}): PurchaseOrder {
  const base = new PurchaseOrder(
    20n,
    "00000000-0000-0000-0000-000000002210",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    null,
    "PO-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-03-02T00:00:00.000Z"),
    new Date("2027-03-20T00:00:00.000Z"),
    PurchaseOrderStatus.Draft,
    null,
    null,
    null,
    [buildPurchaseOrderLine()],
    new Date("2027-03-02T00:00:00.000Z"),
    new Date("2027-03-02T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseOrder.prototype), base, overrides) as PurchaseOrder;
}

export function buildGoodsReceiptLine(overrides: Partial<GoodsReceiptLine> = {}): GoodsReceiptLine {
  const base = new GoodsReceiptLine(
    31n,
    "00000000-0000-0000-0000-000000002311",
    1n,
    30n,
    21n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "500.000000",
    "0.000000",
    "0.000000",
    "0.0500",
    null,
    null,
    null,
    new Date("2027-03-05T00:00:00.000Z"),
    new Date("2027-03-05T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(GoodsReceiptLine.prototype), base, overrides) as GoodsReceiptLine;
}

export function buildGoodsReceipt(overrides: Partial<GoodsReceipt> = {}): GoodsReceipt {
  const base = new GoodsReceipt(
    30n,
    "00000000-0000-0000-0000-000000002310",
    1n,
    "00000000-0000-0000-0000-000000000100",
    20n,
    "GRN-2027-001",
    new Date("2027-03-05T00:00:00.000Z"),
    GoodsReceiptStatus.Received,
    null,
    null,
    null,
    [buildGoodsReceiptLine()],
    new Date("2027-03-05T00:00:00.000Z"),
    new Date("2027-03-05T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(GoodsReceipt.prototype), base, overrides) as GoodsReceipt;
}

export function buildPurchaseInvoiceLine(overrides: Partial<PurchaseInvoiceLine> = {}): PurchaseInvoiceLine {
  const base = new PurchaseInvoiceLine(
    41n,
    "00000000-0000-0000-0000-000000002411",
    1n,
    40n,
    21n,
    "00000000-0000-0000-0000-000000000500",
    "500.000000",
    "0.0500",
    "25.0000",
    "18.0000",
    "4.5000",
    "29.5000",
    "Steel Bolt M8x40",
    new Date("2027-03-06T00:00:00.000Z"),
    new Date("2027-03-06T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseInvoiceLine.prototype), base, overrides) as PurchaseInvoiceLine;
}

export function buildPurchaseInvoice(overrides: Partial<PurchaseInvoice> = {}): PurchaseInvoice {
  const base = new PurchaseInvoice(
    40n,
    "00000000-0000-0000-0000-000000002410",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    20n,
    30n,
    "PINV-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-03-06T00:00:00.000Z"),
    new Date("2027-04-20T00:00:00.000Z"),
    "25.0000",
    "4.5000",
    "29.5000",
    "0.0000",
    "0.0000",
    PurchaseInvoiceStatus.Draft,
    null,
    null,
    null,
    [buildPurchaseInvoiceLine()],
    new Date("2027-03-06T00:00:00.000Z"),
    new Date("2027-03-06T00:00:00.000Z"),
    null,
    null,
    null,
  );
  const merged = Object.assign(Object.create(PurchaseInvoice.prototype), base, overrides) as PurchaseInvoice;
  if (overrides.creditableTaxAmount === undefined && overrides.taxAmount !== undefined) {
    (merged as { creditableTaxAmount: string }).creditableTaxAmount = overrides.taxAmount;
  }
  return merged;
}

export function buildDebitNoteLine(overrides: Partial<DebitNoteLine> = {}): DebitNoteLine {
  const base = new DebitNoteLine(
    51n,
    "00000000-0000-0000-0000-000000002511",
    1n,
    50n,
    41n,
    "00000000-0000-0000-0000-000000000500",
    "50.000000",
    "0.0500",
    "2.5000",
    "18.0000",
    "0.4500",
    "2.9500",
    "Steel Bolt M8x40",
    new Date("2027-03-08T00:00:00.000Z"),
    new Date("2027-03-08T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(DebitNoteLine.prototype), base, overrides) as DebitNoteLine;
}

export function buildDebitNote(overrides: Partial<DebitNote> = {}): DebitNote {
  const base = new DebitNote(
    50n,
    "00000000-0000-0000-0000-000000002510",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    40n,
    null,
    "DBN-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-03-08T00:00:00.000Z"),
    DebitNoteReason.ShortageClaim,
    "2.5000",
    "0.4500",
    "2.9500",
    DebitNoteStatus.Draft,
    null,
    null,
    null,
    [buildDebitNoteLine()],
    new Date("2027-03-08T00:00:00.000Z"),
    new Date("2027-03-08T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(DebitNote.prototype), base, overrides) as DebitNote;
}

export function buildPurchaseReturnLine(overrides: Partial<PurchaseReturnLine> = {}): PurchaseReturnLine {
  const base = new PurchaseReturnLine(
    61n,
    "00000000-0000-0000-0000-000000002611",
    1n,
    60n,
    31n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "50.000000",
    "0.0500",
    null,
    "Defective threads",
    new Date("2027-03-09T00:00:00.000Z"),
    new Date("2027-03-09T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseReturnLine.prototype), base, overrides) as PurchaseReturnLine;
}

export function buildPurchaseReturn(overrides: Partial<PurchaseReturn> = {}): PurchaseReturn {
  const base = new PurchaseReturn(
    60n,
    "00000000-0000-0000-0000-000000002610",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    30n,
    40n,
    "PRT-2027-001",
    new Date("2027-03-09T00:00:00.000Z"),
    PurchaseReturnStatus.Initiated,
    PurchaseReturnReason.Defect,
    null,
    null,
    null,
    "50 defective bolts returned",
    [buildPurchaseReturnLine()],
    new Date("2027-03-09T00:00:00.000Z"),
    new Date("2027-03-09T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PurchaseReturn.prototype), base, overrides) as PurchaseReturn;
}
