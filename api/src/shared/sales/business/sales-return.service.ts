import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { SalesReturn } from "../domain/entities/sales-return.entity";
import { CreateSalesReturnLineProps } from "../domain/entities/sales-return-line.entity";
import { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { SalesReturnStatus } from "../domain/enums/sales-return-status.enum";
import {
  CreditNoteExceedsInvoiceBalanceError,
  InvalidSalesReturnLineError,
  InvalidSalesReturnStatusTransitionError,
  InvoiceNotFoundError,
  SalesReturnAlreadyExistsError,
  SalesReturnInspectionMismatchError,
  SalesReturnInvoiceNotEligibleError,
  SalesReturnNotFoundError,
  SalesReturnQuantityExceedsRemainingError,
  SalesReturnRestockFailedError,
} from "../domain/errors/sales.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { SALES_RETURN_PERMISSIONS, requireSalesReturnPermission } from "./sales-return-authorization";

const QTY_SCALE = 6;
const MONEY_SCALE = 4;
const RATE_SCALE = 4;

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function formatQty(value: bigint): string {
  const str = value.toString().padStart(QTY_SCALE + 1, "0");
  const whole = str.slice(0, -QTY_SCALE);
  const fraction = str.slice(-QTY_SCALE).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

const ELIGIBLE_INVOICE_STATUSES = new Set<InvoiceStatus>([InvoiceStatus.Posted, InvoiceStatus.PartiallyPaid]);

export interface SalesReturnLineInput {
  invoiceLineUuid: string;
  quantityReturned: string;
  warehouseUuid?: string;
}

export interface CreateSalesReturnInput {
  tenantId: bigint;
  userUuid: string;
  invoiceUuid: string;
  warehouseUuid: string;
  returnNumber: string;
  returnDate: Date;
  reason?: string | null;
  notes?: string | null;
  lines: SalesReturnLineInput[];
  createdBy?: bigint | null;
}

export async function createSalesReturn(
  input: CreateSalesReturnInput,
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.create);

  if (input.lines.length === 0) {
    throw new InvalidSalesReturnLineError("A Sales Return must include at least one line item.");
  }

  const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
  if (!invoice) {
    throw new InvoiceNotFoundError(input.invoiceUuid);
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new SalesReturnInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const existing = await deps.repository.findSalesReturnByNumber(input.tenantId, invoice.companyUuid, input.returnNumber);
  if (existing) {
    throw new SalesReturnAlreadyExistsError(invoice.companyUuid, input.returnNumber);
  }

  const priorReturns = await deps.repository.listSalesReturnsByInvoice(input.tenantId, invoice.id);
  const returnedByLineId = new Map<bigint, bigint>();
  for (const prior of priorReturns) {
    for (const line of prior.lines) {
      returnedByLineId.set(
        line.invoiceLineId,
        (returnedByLineId.get(line.invoiceLineId) ?? 0n) + scaled(line.quantityReturned, QTY_SCALE),
      );
    }
  }

  const invoiceLineByUuid = new Map(invoice.lines.map((line) => [line.uuid, line]));
  const seen = new Set<string>();
  const preparedLines: CreateSalesReturnLineProps[] = [];

  for (const item of input.lines) {
    if (seen.has(item.invoiceLineUuid)) {
      throw new InvalidSalesReturnLineError(`Duplicate Invoice line '${item.invoiceLineUuid}' in Sales Return.`);
    }
    seen.add(item.invoiceLineUuid);

    if (!isNonNegativeDecimalString(item.quantityReturned) || scaled(item.quantityReturned, QTY_SCALE) <= 0n) {
      throw new InvalidSalesReturnLineError(`Returned quantity '${item.quantityReturned}' must be greater than zero.`);
    }

    const invoiceLine = invoiceLineByUuid.get(item.invoiceLineUuid);
    if (!invoiceLine) {
      throw new InvalidSalesReturnLineError(`Invoice line '${item.invoiceLineUuid}' does not belong to this Invoice.`);
    }

    const invoiced = scaled(invoiceLine.quantity, QTY_SCALE);
    const alreadyReturned = returnedByLineId.get(invoiceLine.id) ?? 0n;
    const remaining = invoiced - alreadyReturned;
    const requested = scaled(item.quantityReturned, QTY_SCALE);
    if (requested > remaining) {
      throw new SalesReturnQuantityExceedsRemainingError(invoiceLine.uuid, item.quantityReturned, formatQty(remaining));
    }

    preparedLines.push({
      invoiceLineId: invoiceLine.id,
      productUuid: invoiceLine.productUuid,
      warehouseUuid: item.warehouseUuid ?? input.warehouseUuid,
      quantityReturned: item.quantityReturned,
      createdBy: input.createdBy ?? null,
    });
  }

  return deps.repository.createSalesReturn(
    input.tenantId,
    {
      companyUuid: invoice.companyUuid,
      customerId: invoice.customerId,
      invoiceId: invoice.id,
      warehouseUuid: input.warehouseUuid,
      returnNumber: input.returnNumber,
      returnDate: fromCalendarDate(toCalendarDate(input.returnDate)),
      reason: input.reason ?? null,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getSalesReturn(
  input: { tenantId: bigint; userUuid: string; salesReturnUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.view);
  const salesReturn = await deps.repository.findSalesReturnByUuid(input.tenantId, input.salesReturnUuid);
  if (!salesReturn) {
    throw new SalesReturnNotFoundError(input.salesReturnUuid);
  }
  return salesReturn;
}

export async function listSalesReturnsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; invoiceUuid?: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<SalesReturn[]> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.view);
  if (input.invoiceUuid) {
    const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
    if (!invoice) {
      throw new InvoiceNotFoundError(input.invoiceUuid);
    }
    return deps.repository.listSalesReturnsByInvoice(input.tenantId, invoice.id);
  }
  return deps.repository.listSalesReturnsByCompany(input.tenantId, input.companyUuid);
}

export async function approveSalesReturn(
  input: { tenantId: bigint; userUuid: string; salesReturnUuid: string; updatedBy?: bigint | null },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.approve);
  const salesReturn = await deps.repository.findSalesReturnByUuid(input.tenantId, input.salesReturnUuid);
  if (!salesReturn) {
    throw new SalesReturnNotFoundError(input.salesReturnUuid);
  }
  if (salesReturn.status !== SalesReturnStatus.Requested) {
    throw new InvalidSalesReturnStatusTransitionError(salesReturn.status, SalesReturnStatus.Approved);
  }
  return deps.repository.updateSalesReturn(input.tenantId, salesReturn.uuid, {
    status: SalesReturnStatus.Approved,
    approvedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function receiveSalesReturn(
  input: { tenantId: bigint; userUuid: string; salesReturnUuid: string; updatedBy?: bigint | null },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.receive);
  const salesReturn = await deps.repository.findSalesReturnByUuid(input.tenantId, input.salesReturnUuid);
  if (!salesReturn) {
    throw new SalesReturnNotFoundError(input.salesReturnUuid);
  }
  if (salesReturn.status !== SalesReturnStatus.Approved) {
    throw new InvalidSalesReturnStatusTransitionError(salesReturn.status, SalesReturnStatus.Received);
  }
  return deps.repository.updateSalesReturn(input.tenantId, salesReturn.uuid, {
    status: SalesReturnStatus.Received,
    receivedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export interface SalesReturnInspectionLineInput {
  salesReturnLineUuid: string;
  quantityResalable: string;
  quantityDamaged: string;
  inspectionNotes?: string | null;
}

export async function inspectSalesReturn(
  input: {
    tenantId: bigint;
    userUuid: string;
    salesReturnUuid: string;
    lines: SalesReturnInspectionLineInput[];
    updatedBy?: bigint | null;
  },
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.inspect);
  const salesReturn = await deps.repository.findSalesReturnByUuid(input.tenantId, input.salesReturnUuid);
  if (!salesReturn) {
    throw new SalesReturnNotFoundError(input.salesReturnUuid);
  }
  if (salesReturn.status !== SalesReturnStatus.Received) {
    throw new InvalidSalesReturnStatusTransitionError(salesReturn.status, SalesReturnStatus.Inspected);
  }

  const inputByUuid = new Map(input.lines.map((l) => [l.salesReturnLineUuid, l]));
  for (const line of salesReturn.lines) {
    const assessment = inputByUuid.get(line.uuid);
    if (!assessment) {
      throw new InvalidSalesReturnLineError(`Missing condition assessment for Sales Return line '${line.uuid}'.`);
    }
    if (
      !isNonNegativeDecimalString(assessment.quantityResalable) ||
      !isNonNegativeDecimalString(assessment.quantityDamaged)
    ) {
      throw new InvalidSalesReturnLineError(`Inspection quantities for line '${line.uuid}' must be non-negative.`);
    }
    const returned = scaled(line.quantityReturned, QTY_SCALE);
    const resalable = scaled(assessment.quantityResalable, QTY_SCALE);
    const damaged = scaled(assessment.quantityDamaged, QTY_SCALE);
    if (resalable + damaged !== returned) {
      throw new SalesReturnInspectionMismatchError(line.uuid, formatQty(returned), formatQty(resalable + damaged));
    }
  }

  return deps.transactionRunner.run(async (tx) => {
    for (const line of salesReturn.lines) {
      const assessment = inputByUuid.get(line.uuid)!;
      await deps.repository.updateSalesReturnLineInspection(
        input.tenantId,
        line.uuid,
        assessment.quantityResalable,
        assessment.quantityDamaged,
        assessment.inspectionNotes ?? null,
        tx,
      );
    }
    return deps.repository.updateSalesReturn(
      input.tenantId,
      salesReturn.uuid,
      {
        status: SalesReturnStatus.Inspected,
        inspectedAt: deps.clock.now(),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

/**
 * Completes an Inspected Sales Return (SRT-002, SRT-003, ADR-015 §3):
 * - validates Credit Note totals against the Invoice's remaining balance before restocking (CRN-001);
 * - restocks every line's `quantityResalable > 0` via Inventory `receiveReturnedStock` (`RECEIPT`);
 * - automatically generates a Draft Credit Note linked via `salesReturnUuid` (`reason: SALES_RETURN`);
 * - marks Sales Return `COMPLETED` with `creditNoteUuid` and `completedAt`.
 */
export async function completeSalesReturn(
  input: {
    tenantId: bigint;
    userUuid: string;
    salesReturnUuid: string;
    creditNoteNumber: string;
    updatedBy?: bigint | null;
  },
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    inventoryStockReservation: IInventoryStockReservationContract;
    clock: IClock;
  },
): Promise<SalesReturn> {
  await requireSalesReturnPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_RETURN_PERMISSIONS.complete);
  const salesReturn = await deps.repository.findSalesReturnByUuid(input.tenantId, input.salesReturnUuid);
  if (!salesReturn) {
    throw new SalesReturnNotFoundError(input.salesReturnUuid);
  }
  if (salesReturn.status !== SalesReturnStatus.Inspected) {
    throw new InvalidSalesReturnStatusTransitionError(salesReturn.status, SalesReturnStatus.Completed);
  }

  const invoice = await deps.repository.findInvoiceById(input.tenantId, salesReturn.invoiceId);
  if (!invoice) {
    throw new InvoiceNotFoundError(salesReturn.invoiceId.toString());
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new SalesReturnInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const invoiceLineById = new Map(invoice.lines.map((l) => [l.id, l]));
  let subtotalScaled = 0n;
  let taxScaled = 0n;

  const creditNoteLines = salesReturn.lines.map((line) => {
    const invoiceLine = invoiceLineById.get(line.invoiceLineId);
    if (!invoiceLine) {
      throw new InvalidSalesReturnLineError(`Invoice line '${line.invoiceLineId.toString()}' was not found.`);
    }
    const qtyScaled = scaled(line.quantityReturned, QTY_SCALE);
    const unitPriceScaled = scaled(invoiceLine.unitPrice, MONEY_SCALE);
    const lineSubtotal = divRoundHalfUp(qtyScaled * unitPriceScaled, 10n ** BigInt(QTY_SCALE));
    const rateScaled = scaled(invoiceLine.taxRate, RATE_SCALE);
    const lineTax = divRoundHalfUp(lineSubtotal * rateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const lineTotal = lineSubtotal + lineTax;

    subtotalScaled += lineSubtotal;
    taxScaled += lineTax;

    return {
      invoiceLineId: invoiceLine.id,
      productUuid: line.productUuid,
      quantity: line.quantityReturned,
      unitPrice: invoiceLine.unitPrice,
      lineSubtotal: formatMoney(lineSubtotal),
      taxRate: invoiceLine.taxRate,
      taxAmount: formatMoney(lineTax),
      lineTotal: formatMoney(lineTotal),
      description: invoiceLine.description,
      createdBy: input.updatedBy ?? null,
    };
  });

  const totalScaled = subtotalScaled + taxScaled;
  const remainingBalance =
    scaled(invoice.totalAmount, MONEY_SCALE) -
    scaled(invoice.paidAmount, MONEY_SCALE) -
    scaled(invoice.creditedAmount, MONEY_SCALE);

  if (totalScaled > remainingBalance) {
    throw new CreditNoteExceedsInvoiceBalanceError(formatMoney(totalScaled), formatMoney(remainingBalance));
  }

  // Restock resalable goods only (SRT-002); damaged units are NOT restocked.
  const movements = new Map<string, string>();
  for (const line of salesReturn.lines) {
    if (scaled(line.quantityResalable, QTY_SCALE) <= 0n) {
      continue;
    }
    const receipt = await deps.inventoryStockReservation.receiveReturnedStock({
      tenantId: input.tenantId,
      companyUuid: salesReturn.companyUuid,
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: line.quantityResalable,
      referenceUuid: salesReturn.uuid,
    });
    if (!receipt.ok) {
      throw new SalesReturnRestockFailedError(line.productUuid, line.warehouseUuid, receipt.reason);
    }
    movements.set(line.uuid, receipt.stockMovementUuid);
  }

  const now = deps.clock.now();
  return deps.transactionRunner.run(async (tx) => {
    for (const [lineUuid, stockMovementUuid] of movements.entries()) {
      await deps.repository.setSalesReturnLineStockMovement(input.tenantId, lineUuid, stockMovementUuid, tx);
    }

    const creditNote = await deps.repository.createCreditNote(
      input.tenantId,
      {
        companyUuid: salesReturn.companyUuid,
        customerId: salesReturn.customerId,
        invoiceId: salesReturn.invoiceId,
        salesReturnUuid: salesReturn.uuid,
        creditNoteNumber: input.creditNoteNumber,
        currencyUuid: invoice.currencyUuid,
        postingDate: fromCalendarDate(toCalendarDate(now)),
        reason: CreditNoteReason.SalesReturn,
        subtotalAmount: formatMoney(subtotalScaled),
        taxAmount: formatMoney(taxScaled),
        totalAmount: formatMoney(totalScaled),
        notes: `Generated from Sales Return ${salesReturn.returnNumber}`,
        createdBy: input.updatedBy ?? null,
      },
      creditNoteLines,
      tx,
    );

    return deps.repository.updateSalesReturn(
      input.tenantId,
      salesReturn.uuid,
      {
        status: SalesReturnStatus.Completed,
        creditNoteUuid: creditNote.uuid,
        completedAt: now,
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}
