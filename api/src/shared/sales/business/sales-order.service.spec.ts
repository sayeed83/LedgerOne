import { createSalesOrder } from "./create-sales-order.service";
import { createSalesOrderFromQuotation } from "./create-sales-order-from-quotation.service";
import { confirmSalesOrder } from "./confirm-sales-order.service";
import { cancelSalesOrder } from "./cancel-sales-order.service";
import { getSalesOrder, listSalesOrdersByCompany } from "./get-sales-order.service";
import { updateSalesOrder } from "./update-sales-order.service";
import { SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  CreditLimitExceededError,
  InvalidSalesOrderDeliveryDateError,
  InvalidSalesOrderStatusTransitionError,
  PermissionDeniedError,
  QuotationNotConvertibleError,
  StockReservationFailedError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  buildQuotation,
  buildSalesOrder,
  buildSalesOrderLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const COMPANY_UUID = buildPriceList().companyUuid;
const CURRENCY_UUID = buildPriceList().currencyUuid;
const CUSTOMER_UUID = buildCustomer().uuid;
const PRODUCT_UUID = buildPriceListLine().productUuid;
const WAREHOUSE_UUID = "00000000-0000-0000-0000-000000000600";

function setupDeps(grantedKeys: readonly string[]) {
  const deps = createPriceListLineDeps();
  deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract(grantedKeys);
  (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer({ id: 1n, creditLimit: "50000.0000" }));
  (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "50000.0000" })]);
  (deps.repository.findSalesOrderByNumber as jest.Mock).mockResolvedValue(null);
  (deps.repository.findSalesOrderByQuotationId as jest.Mock).mockResolvedValue(null);
  (deps.repository.createSalesOrder as jest.Mock).mockResolvedValue(buildSalesOrder());
  (deps.repository.updateSalesOrder as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildSalesOrder({ ...(props.status ? { status: props.status } : {}) }),
  );
  return deps;
}

describe("Sales Order Business services (Ch.48, ADR-011)", () => {
  it("creates a Draft Sales Order and rejects delivery date before order date", async () => {
    const deps = setupDeps([SALES_ORDER_PERMISSIONS.create]);

    const order = await createSalesOrder(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        orderNumber: "SO-2027-001",
        currencyUuid: CURRENCY_UUID,
        orderDate: day("2027-02-15"),
        requestedDeliveryDate: day("2027-02-28"),
        lines: [{ productUuid: PRODUCT_UUID, warehouseUuid: WAREHOUSE_UUID, quantityOrdered: "100", unitPrice: "10" }],
      },
      deps,
    );
    expect(order.status).toBe(SalesOrderStatus.Draft);

    await expect(
      createSalesOrder(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          customerUuid: CUSTOMER_UUID,
          orderNumber: "SO-2027-002",
          currencyUuid: CURRENCY_UUID,
          orderDate: day("2027-02-15"),
          requestedDeliveryDate: day("2027-02-10"),
          lines: [{ productUuid: PRODUCT_UUID, warehouseUuid: WAREHOUSE_UUID, quantityOrdered: "1", unitPrice: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvalidSalesOrderDeliveryDateError);
  });

  it("converts an Accepted Quotation to a Draft Sales Order atomically (QUO-002)", async () => {
    const deps = setupDeps([SALES_ORDER_PERMISSIONS.create]);
    const accepted = buildQuotation({ status: QuotationStatus.Accepted });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(accepted);

    const order = await createSalesOrderFromQuotation(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        quotationUuid: accepted.uuid,
        orderNumber: "SO-2027-001",
        orderDate: day("2027-02-15"),
        requestedDeliveryDate: day("2027-02-28"),
        warehouseUuid: WAREHOUSE_UUID,
      },
      deps,
    );

    expect(order.status).toBe(SalesOrderStatus.Draft);
    expect(deps.transactionRunner.run).toHaveBeenCalledTimes(1);
    expect(deps.repository.updateQuotation).toHaveBeenCalledWith(
      1n,
      accepted.uuid,
      { status: QuotationStatus.Converted, updatedBy: null },
      undefined,
      "fake-tx",
    );

    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(buildQuotation({ status: QuotationStatus.Sent }));
    await expect(
      createSalesOrderFromQuotation(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          quotationUuid: accepted.uuid,
          orderNumber: "SO-2027-002",
          orderDate: day("2027-02-15"),
          requestedDeliveryDate: day("2027-02-28"),
          warehouseUuid: WAREHOUSE_UUID,
        },
        deps,
      ),
    ).rejects.toThrow(QuotationNotConvertibleError);
  });

  it("confirms order, enforces credit limit (SO-002), and reserves Stock with compensation (SO-001)", async () => {
    const deps = setupDeps([SALES_ORDER_PERMISSIONS.confirm]);
    const order = buildSalesOrder({
      lines: [
        buildSalesOrderLine({ uuid: "00000000-0000-0000-0000-000000000811", quantityOrdered: "100", unitPrice: "10" }),
        buildSalesOrderLine({
          uuid: "00000000-0000-0000-0000-000000000812",
          productUuid: "00000000-0000-0000-0000-000000000501",
          quantityOrdered: "50",
          unitPrice: "10",
        }),
      ],
    });
    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(order);

    const confirmed = await confirmSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: order.uuid }, deps);
    expect(confirmed.status).toBe(SalesOrderStatus.Confirmed);
    expect(deps.inventoryStockReservation.reserveStock).toHaveBeenCalledTimes(2);

    // Credit limit exceeded without override -> CreditLimitExceededError
    (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "100.0000" })]);
    await expect(
      confirmSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: order.uuid }, deps),
    ).rejects.toThrow(CreditLimitExceededError);

    // Credit limit exceeded with override flag but missing override permission -> PermissionDeniedError
    await expect(
      confirmSalesOrder(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: order.uuid, allowCreditOverride: true },
        deps,
      ),
    ).rejects.toThrow(PermissionDeniedError);

    // Second line reservation fails -> compensates first line
    (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "50000.0000" })]);
    (deps.inventoryStockReservation.reserveStock as jest.Mock)
      .mockReset()
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: false, reason: "INSUFFICIENT_STOCK", available: "10.000000" });
    (deps.inventoryStockReservation.releaseStock as jest.Mock).mockReset().mockResolvedValue({ ok: true });

    await expect(
      confirmSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: order.uuid }, deps),
    ).rejects.toThrow(StockReservationFailedError);
    expect(deps.inventoryStockReservation.releaseStock).toHaveBeenCalledTimes(1);
  });

  it("cancels Confirmed / Partially Delivered orders and releases only unfulfilled quantity (SO-004, §48.12)", async () => {
    const deps = setupDeps([SALES_ORDER_PERMISSIONS.cancel]);
    const partial = buildSalesOrder({
      status: SalesOrderStatus.PartiallyDelivered,
      lines: [buildSalesOrderLine({ quantityOrdered: "100.000000", quantityDelivered: "60.000000" })],
    });
    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(partial);

    const cancelled = await cancelSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: partial.uuid }, deps);
    expect(cancelled.status).toBe(SalesOrderStatus.Cancelled);
    expect(deps.inventoryStockReservation.releaseStock).toHaveBeenCalledWith({
      tenantId: 1n,
      companyUuid: COMPANY_UUID,
      warehouseUuid: WAREHOUSE_UUID,
      productUuid: PRODUCT_UUID,
      quantity: "40",
    });

    const delivered = buildSalesOrder({ status: SalesOrderStatus.Delivered });
    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(delivered);
    await expect(
      cancelSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: delivered.uuid }, deps),
    ).rejects.toThrow(InvalidSalesOrderStatusTransitionError);
  });

  it("supports get/list and blocks editing non-Draft orders", async () => {
    const deps = setupDeps([SALES_ORDER_PERMISSIONS.view, SALES_ORDER_PERMISSIONS.edit]);
    const confirmed = buildSalesOrder({ status: SalesOrderStatus.Confirmed });
    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(confirmed);
    (deps.repository.listSalesOrdersByCompany as jest.Mock).mockResolvedValue([confirmed]);

    expect(await getSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: confirmed.uuid }, deps)).toBe(
      confirmed,
    );
    expect(
      await listSalesOrdersByCompany({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, deps),
    ).toEqual([confirmed]);
    await expect(
      updateSalesOrder({ tenantId: 1n, userUuid: ACTOR_USER_UUID, salesOrderUuid: confirmed.uuid, notes: "x" }, deps),
    ).rejects.toThrow(InvalidSalesOrderStatusTransitionError);
  });
});
