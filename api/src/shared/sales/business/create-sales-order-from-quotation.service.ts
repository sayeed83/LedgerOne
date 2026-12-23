import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidSalesOrderDeliveryDateError,
  QuotationNotConvertibleError,
  QuotationNotFoundError,
  SalesOrderAlreadyExistsError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";

export interface CreateSalesOrderFromQuotationInput {
  tenantId: bigint;
  userUuid: string;
  quotationUuid: string;
  orderNumber: string;
  orderDate: Date;
  requestedDeliveryDate: Date;
  warehouseUuid: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface CreateSalesOrderFromQuotationDeps {
  repository: ISalesRepository;
  transactionRunner: ITransactionRunner;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

/** Converts an Accepted Quotation into a Draft Sales Order and marks the Quotation CONVERTED (QUO-002, ADR-011 §6). */
export async function createSalesOrderFromQuotation(
  input: CreateSalesOrderFromQuotationInput,
  deps: CreateSalesOrderFromQuotationDeps,
): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.create);

  const orderDate = toCalendarDate(input.orderDate);
  const requestedDeliveryDate = toCalendarDate(input.requestedDeliveryDate);
  if (requestedDeliveryDate < orderDate) {
    throw new InvalidSalesOrderDeliveryDateError(orderDate, requestedDeliveryDate);
  }

  const quotation = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!quotation) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  if (quotation.status !== QuotationStatus.Accepted) {
    throw new QuotationNotConvertibleError(quotation.uuid, quotation.status);
  }

  const alreadyConverted = await deps.repository.findSalesOrderByQuotationId(input.tenantId, quotation.id);
  if (alreadyConverted) {
    throw new QuotationNotConvertibleError(quotation.uuid, QuotationStatus.Converted);
  }

  const existingNumber = await deps.repository.findSalesOrderByNumber(input.tenantId, quotation.companyUuid, input.orderNumber);
  if (existingNumber) {
    throw new SalesOrderAlreadyExistsError(quotation.companyUuid, input.orderNumber);
  }

  return deps.transactionRunner.run(async (tx) => {
    const order = await deps.repository.createSalesOrder(
      input.tenantId,
      {
        companyUuid: quotation.companyUuid,
        customerId: quotation.customerId,
        quotationId: quotation.id,
        orderNumber: input.orderNumber,
        currencyUuid: quotation.currencyUuid,
        orderDate: fromCalendarDate(orderDate),
        requestedDeliveryDate: fromCalendarDate(requestedDeliveryDate),
        notes: input.notes ?? quotation.notes,
        createdBy: input.createdBy ?? null,
      },
      quotation.lines.map((line) => ({
        productUuid: line.productUuid,
        warehouseUuid: input.warehouseUuid,
        priceListUuid: line.priceListUuid,
        quantityOrdered: line.quantity,
        unitPrice: line.unitPrice,
        isManualPrice: line.isManualPrice,
        description: line.description,
        createdBy: input.createdBy ?? null,
      })),
      tx,
    );

    await deps.repository.updateQuotation(
      input.tenantId,
      quotation.uuid,
      { status: QuotationStatus.Converted, updatedBy: input.createdBy ?? null },
      undefined,
      tx,
    );

    return order;
  });
}
