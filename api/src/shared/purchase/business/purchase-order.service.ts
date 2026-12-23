import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PurchaseOrder } from "../domain/entities/purchase-order.entity";
import { CreatePurchaseOrderLineProps } from "../domain/entities/purchase-order-line.entity";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import {
  InvalidPurchaseOrderDeliveryDateError,
  InvalidPurchaseOrderLineError,
  InvalidPurchaseOrderStatusTransitionError,
  PurchaseOrderAlreadyExistsError,
  PurchaseOrderNotFoundError,
  PurchaseOrderSelfApprovalError,
  PurchaseRequestNotConvertibleError,
  PurchaseRequestNotFoundError,
  VendorNotActiveError,
  VendorNotFoundError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { PURCHASE_ORDER_PERMISSIONS, requirePurchaseOrderPermission } from "./purchase-order-authorization";

const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;
const isoDate = (date: Date) => date.toISOString().slice(0, 10);

function validateLines(lines: PurchaseOrderLineInput[], createdBy: bigint | null): CreatePurchaseOrderLineProps[] {
  if (lines.length === 0) {
    throw new InvalidPurchaseOrderLineError("A Purchase Order must include at least one line item.");
  }
  return lines.map((line) => {
    if (!UNSIGNED_DECIMAL.test(line.quantityOrdered) || Number(line.quantityOrdered) <= 0) {
      throw new InvalidPurchaseOrderLineError(`Line quantity '${line.quantityOrdered}' must be greater than zero.`);
    }
    if (!UNSIGNED_DECIMAL.test(line.unitPrice)) {
      throw new InvalidPurchaseOrderLineError(`Line unitPrice '${line.unitPrice}' must be non-negative.`);
    }
    return {
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      quantityOrdered: line.quantityOrdered,
      unitPrice: line.unitPrice,
      description: line.description ?? null,
      createdBy,
    };
  });
}

export interface PurchaseOrderLineInput {
  productUuid: string;
  warehouseUuid: string;
  quantityOrdered: string;
  unitPrice: string;
  description?: string | null;
}

export interface CreatePurchaseOrderInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  vendorUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  expectedDeliveryDate: Date;
  notes?: string | null;
  lines: PurchaseOrderLineInput[];
  createdBy?: bigint | null;
}

export async function createPurchaseOrder(
  input: CreatePurchaseOrderInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.create,
  );

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor || vendor.companyUuid !== input.companyUuid) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  if (vendor.status !== VendorStatus.Active) {
    throw new VendorNotActiveError(vendor.uuid, vendor.status);
  }

  if (input.expectedDeliveryDate.getTime() < input.orderDate.getTime()) {
    throw new InvalidPurchaseOrderDeliveryDateError(isoDate(input.orderDate), isoDate(input.expectedDeliveryDate));
  }

  const existing = await deps.repository.findPurchaseOrderByNumber(input.tenantId, input.companyUuid, input.orderNumber);
  if (existing) {
    throw new PurchaseOrderAlreadyExistsError(input.companyUuid, input.orderNumber);
  }

  const preparedLines = validateLines(input.lines, input.createdBy ?? null);
  return deps.repository.createPurchaseOrder(
    input.tenantId,
    {
      companyUuid: input.companyUuid,
      vendorId: vendor.id,
      orderNumber: input.orderNumber,
      currencyUuid: input.currencyUuid,
      orderDate: input.orderDate,
      expectedDeliveryDate: input.expectedDeliveryDate,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export interface CreatePurchaseOrderFromRequestInput {
  tenantId: bigint;
  userUuid: string;
  purchaseRequestUuid: string;
  vendorUuid: string;
  warehouseUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  expectedDeliveryDate: Date;
  defaultUnitPrice?: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

/**
 * Converts an APPROVED Purchase Request into a Draft Purchase Order (PO-001, PRQ-001, ADR-019)
 * and marks the Purchase Request `CONVERTED` atomically.
 */
export async function createPurchaseOrderFromRequest(
  input: CreatePurchaseOrderFromRequestInput,
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.create,
  );

  const request = await deps.repository.findPurchaseRequestByUuid(input.tenantId, input.purchaseRequestUuid);
  if (!request) {
    throw new PurchaseRequestNotFoundError(input.purchaseRequestUuid);
  }
  if (request.status !== PurchaseRequestStatus.Approved) {
    throw new PurchaseRequestNotConvertibleError(request.uuid, request.status);
  }

  const vendor = await deps.repository.findVendorByUuid(input.tenantId, input.vendorUuid);
  if (!vendor || vendor.companyUuid !== request.companyUuid) {
    throw new VendorNotFoundError(input.vendorUuid);
  }
  if (vendor.status !== VendorStatus.Active) {
    throw new VendorNotActiveError(vendor.uuid, vendor.status);
  }

  if (input.expectedDeliveryDate.getTime() < input.orderDate.getTime()) {
    throw new InvalidPurchaseOrderDeliveryDateError(isoDate(input.orderDate), isoDate(input.expectedDeliveryDate));
  }

  const existing = await deps.repository.findPurchaseOrderByNumber(input.tenantId, request.companyUuid, input.orderNumber);
  if (existing) {
    throw new PurchaseOrderAlreadyExistsError(request.companyUuid, input.orderNumber);
  }

  const preparedLines: CreatePurchaseOrderLineProps[] = request.lines.map((line) => {
    if (!line.productUuid) {
      throw new InvalidPurchaseOrderLineError(
        `Purchase Request line '${line.uuid}' has no Product and cannot convert to a stock Purchase Order line.`,
      );
    }
    const unitPrice = line.estimatedUnitPrice ?? input.defaultUnitPrice ?? "0";
    if (!UNSIGNED_DECIMAL.test(unitPrice)) {
      throw new InvalidPurchaseOrderLineError(`Line unitPrice '${unitPrice}' must be non-negative.`);
    }
    return {
      productUuid: line.productUuid,
      warehouseUuid: input.warehouseUuid,
      quantityOrdered: line.quantity,
      unitPrice,
      description: line.description,
      createdBy: input.createdBy ?? null,
    };
  });

  return deps.transactionRunner.run(async (tx) => {
    const order = await deps.repository.createPurchaseOrder(
      input.tenantId,
      {
        companyUuid: request.companyUuid,
        vendorId: vendor.id,
        purchaseRequestId: request.id,
        orderNumber: input.orderNumber,
        currencyUuid: input.currencyUuid,
        orderDate: input.orderDate,
        expectedDeliveryDate: input.expectedDeliveryDate,
        notes: input.notes ?? request.justification ?? null,
        createdBy: input.createdBy ?? null,
      },
      preparedLines,
      tx,
    );
    await deps.repository.updatePurchaseRequest(
      input.tenantId,
      request.uuid,
      { status: PurchaseRequestStatus.Converted, updatedBy: input.createdBy ?? null },
      undefined,
      tx,
    );
    return order;
  });
}

export async function getPurchaseOrder(
  input: { tenantId: bigint; userUuid: string; purchaseOrderUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.view,
  );
  const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!order) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  return order;
}

export async function listPurchaseOrdersByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseOrder[]> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.view,
  );
  return deps.repository.listPurchaseOrdersByCompany(input.tenantId, input.companyUuid);
}

export async function updatePurchaseOrder(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseOrderUuid: string;
    currencyUuid?: string;
    orderDate?: Date;
    expectedDeliveryDate?: Date;
    notes?: string | null;
    lines?: PurchaseOrderLineInput[];
    updatedBy?: bigint | null;
  },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.edit,
  );
  const existing = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!existing) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  if (existing.status !== PurchaseOrderStatus.Draft) {
    throw new InvalidPurchaseOrderStatusTransitionError(existing.status, PurchaseOrderStatus.Draft);
  }

  const nextOrderDate = input.orderDate ?? existing.orderDate;
  const nextDeliveryDate = input.expectedDeliveryDate ?? existing.expectedDeliveryDate;
  if (nextDeliveryDate.getTime() < nextOrderDate.getTime()) {
    throw new InvalidPurchaseOrderDeliveryDateError(isoDate(nextOrderDate), isoDate(nextDeliveryDate));
  }

  const lines = input.lines ? validateLines(input.lines, input.updatedBy ?? null) : undefined;
  return deps.repository.updatePurchaseOrder(
    input.tenantId,
    existing.uuid,
    {
      currencyUuid: input.currencyUuid,
      orderDate: input.orderDate,
      expectedDeliveryDate: input.expectedDeliveryDate,
      notes: input.notes,
      updatedBy: input.updatedBy ?? null,
    },
    lines,
  );
}

export async function confirmPurchaseOrder(
  input: { tenantId: bigint; userUuid: string; purchaseOrderUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.confirm,
  );
  const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!order) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  if (order.status !== PurchaseOrderStatus.Draft) {
    throw new InvalidPurchaseOrderStatusTransitionError(order.status, PurchaseOrderStatus.Confirmed);
  }

  if (order.purchaseRequestId) {
    const request = await deps.repository.findPurchaseRequestById(input.tenantId, order.purchaseRequestId);
    if (request && request.requesterUserUuid === input.userUuid) {
      throw new PurchaseOrderSelfApprovalError(input.userUuid);
    }
  }

  return deps.repository.updatePurchaseOrder(input.tenantId, order.uuid, {
    status: PurchaseOrderStatus.Confirmed,
    confirmedAt: deps.clock.now(),
    confirmedByUserUuid: input.userUuid,
    updatedBy: input.updatedBy ?? null,
  });
}

export async function cancelPurchaseOrder(
  input: { tenantId: bigint; userUuid: string; purchaseOrderUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseOrder> {
  await requirePurchaseOrderPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_ORDER_PERMISSIONS.cancel,
  );
  const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!order) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  if (order.status !== PurchaseOrderStatus.Draft) {
    throw new InvalidPurchaseOrderStatusTransitionError(order.status, PurchaseOrderStatus.Cancelled);
  }
  return deps.repository.updatePurchaseOrder(input.tenantId, order.uuid, {
    status: PurchaseOrderStatus.Cancelled,
    updatedBy: input.updatedBy ?? null,
  });
}
