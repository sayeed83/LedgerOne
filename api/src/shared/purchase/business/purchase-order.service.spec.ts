import {
  cancelPurchaseOrder,
  confirmPurchaseOrder,
  createPurchaseOrder,
  createPurchaseOrderFromRequest,
  getPurchaseOrder,
  listPurchaseOrdersByCompany,
} from "./purchase-order.service";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import {
  InvalidPurchaseOrderDeliveryDateError,
  InvalidPurchaseOrderStatusTransitionError,
  PermissionDeniedError,
  PurchaseOrderAlreadyExistsError,
  PurchaseOrderNotFoundError,
  PurchaseOrderSelfApprovalError,
  PurchaseRequestNotConvertibleError,
  VendorNotActiveError,
} from "../domain/errors/purchase.errors";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildPurchaseOrder,
  buildPurchaseRequest,
  buildVendor,
  createPurchaseDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Purchase Order service (Ch.56, PO-001–PO-004, ADR-019)", () => {
  it("requires an ACTIVE Vendor (VEN-003) and rejects duplicate numbers or bad delivery dates", async () => {
    const deps = createPurchaseDeps();
    const vendor = buildVendor({ status: VendorStatus.Prospect });
    deps.repository.findVendorByUuid.mockResolvedValue(vendor);

    await expect(
      createPurchaseOrder(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: vendor.companyUuid,
          vendorUuid: vendor.uuid,
          orderNumber: "PO-2027-001",
          currencyUuid: buildPurchaseOrder().currencyUuid,
          orderDate: day("2027-03-02"),
          expectedDeliveryDate: day("2027-03-20"),
          lines: [{ productUuid: "00000000-0000-0000-0000-000000000500", warehouseUuid: "00000000-0000-0000-0000-000000000600", quantityOrdered: "10", unitPrice: "5" }],
        },
        deps,
      ),
    ).rejects.toThrow(VendorNotActiveError);

    deps.repository.findVendorByUuid.mockResolvedValue(buildVendor({ status: VendorStatus.Active }));
    await expect(
      createPurchaseOrder(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: vendor.companyUuid,
          vendorUuid: vendor.uuid,
          orderNumber: "PO-2027-001",
          currencyUuid: buildPurchaseOrder().currencyUuid,
          orderDate: day("2027-03-20"),
          expectedDeliveryDate: day("2027-03-02"),
          lines: [{ productUuid: "00000000-0000-0000-0000-000000000500", warehouseUuid: "00000000-0000-0000-0000-000000000600", quantityOrdered: "10", unitPrice: "5" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvalidPurchaseOrderDeliveryDateError);

    deps.repository.findPurchaseOrderByNumber.mockResolvedValue(buildPurchaseOrder());
    await expect(
      createPurchaseOrder(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: vendor.companyUuid,
          vendorUuid: vendor.uuid,
          orderNumber: "PO-2027-001",
          currencyUuid: buildPurchaseOrder().currencyUuid,
          orderDate: day("2027-03-02"),
          expectedDeliveryDate: day("2027-03-20"),
          lines: [{ productUuid: "00000000-0000-0000-0000-000000000500", warehouseUuid: "00000000-0000-0000-0000-000000000600", quantityOrdered: "10", unitPrice: "5" }],
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseOrderAlreadyExistsError);
  });

  it("converts an APPROVED Purchase Request to a Draft PO and marks PR CONVERTED atomically (PO-001, PRQ-001)", async () => {
    const deps = createPurchaseDeps();
    const pr = buildPurchaseRequest({ status: PurchaseRequestStatus.Approved });
    const vendor = buildVendor({ status: VendorStatus.Active });
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(pr);
    deps.repository.findVendorByUuid.mockResolvedValue(vendor);
    deps.repository.findPurchaseOrderByNumber.mockResolvedValue(null);
    deps.repository.createPurchaseOrder.mockResolvedValue(buildPurchaseOrder({ purchaseRequestId: pr.id }));

    const order = await createPurchaseOrderFromRequest(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseRequestUuid: pr.uuid,
        vendorUuid: vendor.uuid,
        warehouseUuid: "00000000-0000-0000-0000-000000000600",
        orderNumber: "PO-2027-001",
        currencyUuid: buildPurchaseOrder().currencyUuid,
        orderDate: day("2027-03-02"),
        expectedDeliveryDate: day("2027-03-20"),
      },
      deps,
    );

    expect(order.purchaseRequestId).toBe(pr.id);
    expect(deps.repository.updatePurchaseRequest).toHaveBeenCalledWith(
      TENANT_ID,
      pr.uuid,
      expect.objectContaining({ status: PurchaseRequestStatus.Converted }),
      undefined,
      "fake-tx",
    );

    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(buildPurchaseRequest({ status: PurchaseRequestStatus.Draft }));
    await expect(
      createPurchaseOrderFromRequest(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseRequestUuid: pr.uuid,
          vendorUuid: vendor.uuid,
          warehouseUuid: "00000000-0000-0000-0000-000000000600",
          orderNumber: "PO-2027-002",
          currencyUuid: buildPurchaseOrder().currencyUuid,
          orderDate: day("2027-03-02"),
          expectedDeliveryDate: day("2027-03-20"),
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseRequestNotConvertibleError);
  });

  it("blocks PR requester from confirming their own converted PO (APR-002, §56.18)", async () => {
    const deps = createPurchaseDeps();
    const pr = buildPurchaseRequest({ id: 10n, requesterUserUuid: ACTOR_USER_UUID });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Draft, purchaseRequestId: 10n });
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(po);
    deps.repository.findPurchaseRequestById.mockResolvedValue(pr);
    deps.repository.updatePurchaseOrder.mockImplementation(async (_t, _u, props) =>
      buildPurchaseOrder({ ...po, status: props.status, confirmedByUserUuid: props.confirmedByUserUuid }),
    );

    await expect(
      confirmPurchaseOrder({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseOrderUuid: po.uuid }, deps),
    ).rejects.toThrow(PurchaseOrderSelfApprovalError);

    const confirmed = await confirmPurchaseOrder(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, purchaseOrderUuid: po.uuid },
      deps,
    );
    expect(confirmed.status).toBe(PurchaseOrderStatus.Confirmed);
    expect(confirmed.confirmedByUserUuid).toBe(APPROVER_USER_UUID);
  });

  it("cancels Draft orders, rejects cancelling Confirmed orders, and enforces AUTHZ-003", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(buildPurchaseOrder({ status: PurchaseOrderStatus.Draft }));
    deps.repository.updatePurchaseOrder.mockImplementation(async (_t, _u, props) => buildPurchaseOrder({ status: props.status }));

    const cancelled = await cancelPurchaseOrder({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseOrderUuid: buildPurchaseOrder().uuid }, deps);
    expect(cancelled.status).toBe(PurchaseOrderStatus.Cancelled);

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed }));
    await expect(
      cancelPurchaseOrder({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseOrderUuid: buildPurchaseOrder().uuid }, deps),
    ).rejects.toThrow(InvalidPurchaseOrderStatusTransitionError);

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(null);
    await expect(getPurchaseOrder({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseOrderUuid: "missing" }, deps)).rejects.toThrow(
      PurchaseOrderNotFoundError,
    );

    const noPerm = createPurchaseDeps([]);
    await expect(
      listPurchaseOrdersByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildPurchaseOrder().companyUuid }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
