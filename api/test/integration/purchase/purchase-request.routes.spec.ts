import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createPurchaseRequestRouter } from "../../../src/shared/purchase";
import { PURCHASE_REQUEST_PERMISSIONS, PurchaseRequestPermissionKey } from "../../../src/shared/purchase/business/purchase-request-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { PurchaseRequestStatus } from "../../../src/shared/purchase/domain/enums/purchase-request-status.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildPurchaseRequest,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PURCHASE_REQUEST_PERMISSIONS) as PurchaseRequestPermissionKey[];
const PR = buildPurchaseRequest();

function buildApp(deps: PurchaseDependencies, userUuid: string = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/purchase-requests", createPurchaseRequestRouter(deps));
  return app;
}

describe("Purchase Request routes (Ch.55, ADR-018)", () => {
  it("POST /api/v1/purchase-requests creates a Draft request (201) without internal IDs", async () => {
    const deps = createPurchaseDeps([PURCHASE_REQUEST_PERMISSIONS.create]);
    deps.repository.findPurchaseRequestByNumber.mockResolvedValue(null);
    deps.repository.createPurchaseRequest.mockResolvedValue(PR);

    const res = await request(buildApp(deps))
      .post("/api/v1/purchase-requests")
      .send({
        companyUuid: PR.companyUuid,
        requestNumber: "PRQ-2027-001",
        requestDate: "2027-03-01",
        lines: [{ description: "Steel Bolt M8x40", quantity: "500" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(PurchaseRequestStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.requesterUserUuid).toBe(ACTOR_USER_UUID);
  });

  it("blocks requester self-approval with 403 PRC_PURCHASE_REQUEST_SELF_APPROVAL (APR-002)", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    const pending = buildPurchaseRequest({ status: PurchaseRequestStatus.PendingApproval, requesterUserUuid: ACTOR_USER_UUID });
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(pending);

    const selfAttempt = await request(buildApp(deps, ACTOR_USER_UUID)).post(`/api/v1/purchase-requests/${PR.uuid}/approve`);
    expect(selfAttempt.status).toBe(403);
    expect(selfAttempt.body.error.code).toBe("PRC_PURCHASE_REQUEST_SELF_APPROVAL");

    deps.repository.updatePurchaseRequest.mockImplementation(async (_t, _u, props) =>
      buildPurchaseRequest({ ...pending, status: props.status, approverUserUuid: props.approverUserUuid }),
    );
    const approved = await request(buildApp(deps, APPROVER_USER_UUID)).post(`/api/v1/purchase-requests/${PR.uuid}/approve`);
    expect(approved.status).toBe(200);
    expect(approved.body.data.status).toBe(PurchaseRequestStatus.Approved);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/purchase-requests").query({ companyUuid: PR.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPurchaseRequestsByCompany).not.toHaveBeenCalled();
  });
});
