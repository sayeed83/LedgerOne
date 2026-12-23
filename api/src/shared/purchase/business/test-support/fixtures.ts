import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import { Vendor } from "../../domain/entities/vendor.entity";
import { VendorStatus } from "../../domain/enums/vendor-status.enum";
import { PurchaseRequest } from "../../domain/entities/purchase-request.entity";
import { PurchaseRequestLine } from "../../domain/entities/purchase-request-line.entity";
import { PurchaseRequestStatus } from "../../domain/enums/purchase-request-status.enum";
import { PurchaseOrder } from "../../domain/entities/purchase-order.entity";
import { PurchaseOrderLine } from "../../domain/entities/purchase-order-line.entity";
import { PurchaseOrderStatus } from "../../domain/enums/purchase-order-status.enum";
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

export function createFakePurchaseRepository(): jest.Mocked<IPurchaseRepository> {
  return {
    createVendor: jest.fn(),
    updateVendor: jest.fn(),
    findVendorByUuid: jest.fn(),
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
  };
}

export function createPurchaseDeps(grantedKeys?: readonly string[]) {
  return {
    repository: createFakePurchaseRepository(),
    transactionRunner: createFakeTransactionRunner(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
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
