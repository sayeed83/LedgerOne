import { createDelivery, dispatchDelivery, getDelivery, listDeliveriesByCompany, markDeliveryDelivered } from "./delivery.service";
import { DELIVERY_PERMISSIONS } from "./delivery-authorization";
import { DeliveryStatus } from "../domain/enums/delivery-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  DeliveryOrderNotEligibleError,
  DeliveryQuantityExceedsRemainingError,
  DeliveryStockIssueFailedError,
  InvalidDeliveryStatusTransitionError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildDelivery,
  buildDeliveryLine,
  buildSalesOrder,
  buildSalesOrderLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function setupDeps(grantedKeys: readonly string[]) {
  const deps = createPriceListLineDeps();
  deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract(grantedKeys);
  const order = buildSalesOrder({
    status: SalesOrderStatus.Confirmed,
    lines: [buildSalesOrderLine({ id: 70n, quantityOrdered: "100.000000", quantityDelivered: "0.000000" })],
  });
  (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(order);
  (deps.repository.findSalesOrderById as jest.Mock).mockResolvedValue(order);
  (deps.repository.findDeliveryByNumber as jest.Mock).mockResolvedValue(null);
  (deps.repository.createDelivery as jest.Mock).mockResolvedValue(buildDelivery());
  (deps.repository.updateDelivery as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildDelivery({ ...(props.status ? { status: props.status } : {}) }),
  );
  return { deps, order };
}

describe("Delivery Business services (Ch.49, ADR-012)", () => {
  it("prepares a Delivery against a Confirmed Sales Order and enforces DLV-001/DLV-003", async () => {
    const { deps, order } = setupDeps([DELIVERY_PERMISSIONS.create]);

    const delivery = await createDelivery(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        salesOrderUuid: order.uuid,
        deliveryNumber: "DLV-2027-001",
        deliveryDate: day("2027-02-20"),
        lines: [{ salesOrderLineUuid: order.lines[0]!.uuid, quantity: "60" }],
      },
      deps,
    );
    expect(delivery.status).toBe(DeliveryStatus.Prepared);

    await expect(
      createDelivery(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          salesOrderUuid: order.uuid,
          deliveryNumber: "DLV-2027-002",
          deliveryDate: day("2027-02-20"),
          lines: [{ salesOrderLineUuid: order.lines[0]!.uuid, quantity: "120" }],
        },
        deps,
      ),
    ).rejects.toThrow(DeliveryQuantityExceedsRemainingError);

    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(buildSalesOrder({ status: SalesOrderStatus.Draft }));
    await expect(
      createDelivery(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          salesOrderUuid: order.uuid,
          deliveryNumber: "DLV-2027-003",
          deliveryDate: day("2027-02-20"),
          lines: [{ salesOrderLineUuid: order.lines[0]!.uuid, quantity: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(DeliveryOrderNotEligibleError);
  });

  it("dispatches partial then final Deliveries, issuing Stock and updating Sales Order status (DLV-002, SO-003)", async () => {
    const { deps, order } = setupDeps([DELIVERY_PERMISSIONS.dispatch, DELIVERY_PERMISSIONS.complete]);
    const partialDelivery = buildDelivery({
      lines: [buildDeliveryLine({ salesOrderLineId: 70n, quantity: "60.000000" })],
    });
    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(partialDelivery);

    const dispatched = await dispatchDelivery({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: partialDelivery.uuid }, deps);
    expect(dispatched.status).toBe(DeliveryStatus.Dispatched);
    expect(deps.inventoryStockReservation.issueReservedStock).toHaveBeenCalledTimes(1);
    expect(deps.repository.setDeliveryLineStockMovement).toHaveBeenCalledWith(
      1n,
      partialDelivery.lines[0]!.uuid,
      "00000000-0000-0000-0000-000000000999",
      "fake-tx",
    );
    expect(deps.repository.updateSalesOrderLineDelivered).toHaveBeenCalledWith(1n, 70n, "60", "fake-tx");
    expect(deps.repository.updateSalesOrder).toHaveBeenCalledWith(
      1n,
      order.uuid,
      { status: SalesOrderStatus.PartiallyDelivered, updatedBy: null },
      undefined,
      "fake-tx",
    );

    // Final 40 units -> Sales Order transitions to DELIVERED
    const remainingOrder = buildSalesOrder({
      status: SalesOrderStatus.PartiallyDelivered,
      lines: [buildSalesOrderLine({ id: 70n, quantityOrdered: "100.000000", quantityDelivered: "60.000000" })],
    });
    const finalDelivery = buildDelivery({
      lines: [buildDeliveryLine({ salesOrderLineId: 70n, quantity: "40.000000" })],
    });
    (deps.repository.findSalesOrderById as jest.Mock).mockResolvedValue(remainingOrder);
    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(finalDelivery);

    await dispatchDelivery({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: finalDelivery.uuid }, deps);
    expect(deps.repository.updateSalesOrder).toHaveBeenLastCalledWith(
      1n,
      remainingOrder.uuid,
      { status: SalesOrderStatus.Delivered, updatedBy: null },
      undefined,
      "fake-tx",
    );

    // Mark delivered requires Dispatched status
    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(buildDelivery({ status: DeliveryStatus.Dispatched }));
    expect((await markDeliveryDelivered({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: finalDelivery.uuid }, deps)).status).toBe(
      DeliveryStatus.Delivered,
    );

    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(buildDelivery({ status: DeliveryStatus.Prepared }));
    await expect(
      markDeliveryDelivered({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: finalDelivery.uuid }, deps),
    ).rejects.toThrow(InvalidDeliveryStatusTransitionError);
  });

  it("propagates Stock issue failures loudly without mutating Sales Order or Delivery", async () => {
    const { deps } = setupDeps([DELIVERY_PERMISSIONS.dispatch]);
    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(buildDelivery());
    (deps.inventoryStockReservation.issueReservedStock as jest.Mock).mockResolvedValue({
      ok: false,
      reason: "INSUFFICIENT_STOCK",
      available: "0",
    });

    await expect(
      dispatchDelivery({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: buildDelivery().uuid }, deps),
    ).rejects.toThrow(DeliveryStockIssueFailedError);
    expect(deps.repository.updateDelivery).not.toHaveBeenCalled();
  });

  it("supports get and company/order list queries", async () => {
    const { deps, order } = setupDeps([DELIVERY_PERMISSIONS.view]);
    const delivery = buildDelivery();
    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(delivery);
    (deps.repository.listDeliveriesByCompany as jest.Mock).mockResolvedValue([delivery]);
    (deps.repository.listDeliveriesBySalesOrder as jest.Mock).mockResolvedValue([delivery]);

    expect(await getDelivery({ tenantId: 1n, userUuid: ACTOR_USER_UUID, deliveryUuid: delivery.uuid }, deps)).toBe(delivery);
    expect(await listDeliveriesByCompany({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: order.companyUuid }, deps)).toEqual([delivery]);
    expect(
      await listDeliveriesByCompany({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: order.companyUuid, salesOrderUuid: order.uuid }, deps),
    ).toEqual([delivery]);
  });
});
