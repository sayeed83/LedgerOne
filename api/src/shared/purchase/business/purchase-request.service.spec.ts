import {
  approvePurchaseRequest,
  createPurchaseRequest,
  getPurchaseRequest,
  listPurchaseRequestsByCompany,
  rejectPurchaseRequest,
  submitPurchaseRequest,
  updatePurchaseRequest,
} from "./purchase-request.service";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import {
  InvalidPurchaseRequestLineError,
  InvalidPurchaseRequestStatusTransitionError,
  PermissionDeniedError,
  PurchaseRequestAlreadyExistsError,
  PurchaseRequestNotFoundError,
  PurchaseRequestSelfApprovalError,
} from "../domain/errors/purchase.errors";
import { ACTOR_USER_UUID, APPROVER_USER_UUID, buildPurchaseRequest, createPurchaseDeps } from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Purchase Request service (Ch.55, PRQ-001–PRQ-003, ADR-018)", () => {
  it("creates a Draft Purchase Request (Product or service line) and rejects duplicates", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findPurchaseRequestByNumber.mockResolvedValue(null);
    deps.repository.createPurchaseRequest.mockResolvedValue(buildPurchaseRequest());

    const created = await createPurchaseRequest(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: buildPurchaseRequest().companyUuid,
        requestNumber: "PRQ-2027-001",
        requestDate: day("2027-03-01"),
        lines: [{ description: "Annual calibration service", quantity: "1" }],
      },
      deps,
    );
    expect(created.status).toBe(PurchaseRequestStatus.Draft);

    deps.repository.findPurchaseRequestByNumber.mockResolvedValue(buildPurchaseRequest());
    await expect(
      createPurchaseRequest(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: buildPurchaseRequest().companyUuid,
          requestNumber: "PRQ-2027-001",
          requestDate: day("2027-03-01"),
          lines: [{ description: "x", quantity: "1" }],
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseRequestAlreadyExistsError);
  });

  it("validates lines have Product or description and quantity > 0 (Ch.55.8)", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findPurchaseRequestByNumber.mockResolvedValue(null);

    await expect(
      createPurchaseRequest(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: buildPurchaseRequest().companyUuid,
          requestNumber: "PRQ-BAD-1",
          requestDate: day("2027-03-01"),
          lines: [{ quantity: "5" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvalidPurchaseRequestLineError);

    await expect(
      createPurchaseRequest(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: buildPurchaseRequest().companyUuid,
          requestNumber: "PRQ-BAD-2",
          requestDate: day("2027-03-01"),
          lines: [{ description: "Bolts", quantity: "0" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvalidPurchaseRequestLineError);
  });

  it("submits Draft -> PendingApproval and blocks editing non-Draft requests", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(buildPurchaseRequest({ status: PurchaseRequestStatus.Draft }));
    deps.repository.updatePurchaseRequest.mockImplementation(async (_t, _u, props) => buildPurchaseRequest({ status: props.status }));

    const submitted = await submitPurchaseRequest(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseRequestUuid: buildPurchaseRequest().uuid },
      deps,
    );
    expect(submitted.status).toBe(PurchaseRequestStatus.PendingApproval);

    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(buildPurchaseRequest({ status: PurchaseRequestStatus.PendingApproval }));
    await expect(
      updatePurchaseRequest(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseRequestUuid: buildPurchaseRequest().uuid, justification: "late edit" },
        deps,
      ),
    ).rejects.toThrow(InvalidPurchaseRequestStatusTransitionError);
  });

  it("enforces APR-002 self-approval prevention (§55.18) and allows independent approver", async () => {
    const deps = createPurchaseDeps();
    const pending = buildPurchaseRequest({ status: PurchaseRequestStatus.PendingApproval, requesterUserUuid: ACTOR_USER_UUID });
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(pending);
    deps.repository.updatePurchaseRequest.mockImplementation(async (_t, _u, props) =>
      buildPurchaseRequest({ ...pending, status: props.status, approverUserUuid: props.approverUserUuid }),
    );

    await expect(
      approvePurchaseRequest({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseRequestUuid: pending.uuid }, deps),
    ).rejects.toThrow(PurchaseRequestSelfApprovalError);

    await expect(
      rejectPurchaseRequest({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseRequestUuid: pending.uuid }, deps),
    ).rejects.toThrow(PurchaseRequestSelfApprovalError);

    const approved = await approvePurchaseRequest(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, purchaseRequestUuid: pending.uuid },
      deps,
    );
    expect(approved.status).toBe(PurchaseRequestStatus.Approved);
    expect(approved.approverUserUuid).toBe(APPROVER_USER_UUID);
  });

  it("allows independent rejection with reason and enforces AUTHZ-003 + not-found", async () => {
    const deps = createPurchaseDeps();
    const pending = buildPurchaseRequest({ status: PurchaseRequestStatus.PendingApproval, requesterUserUuid: ACTOR_USER_UUID });
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(pending);
    deps.repository.updatePurchaseRequest.mockImplementation(async (_t, _u, props) =>
      buildPurchaseRequest({ ...pending, status: props.status, rejectionReason: props.rejectionReason }),
    );

    const rejected = await rejectPurchaseRequest(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, purchaseRequestUuid: pending.uuid, rejectionReason: "Over budget" },
      deps,
    );
    expect(rejected.status).toBe(PurchaseRequestStatus.Rejected);
    expect(rejected.rejectionReason).toBe("Over budget");

    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(null);
    await expect(
      getPurchaseRequest({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseRequestUuid: "missing" }, deps),
    ).rejects.toThrow(PurchaseRequestNotFoundError);

    const noPerm = createPurchaseDeps([]);
    await expect(
      listPurchaseRequestsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: pending.companyUuid }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
