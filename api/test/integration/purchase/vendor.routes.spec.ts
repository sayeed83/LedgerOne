import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createVendorRouter } from "../../../src/shared/purchase";
import { VENDOR_PERMISSIONS, VendorPermissionKey } from "../../../src/shared/purchase/business/vendor-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { VendorStatus } from "../../../src/shared/purchase/domain/enums/vendor-status.enum";
import { ACTOR_USER_UUID, buildVendor, createPurchaseDeps } from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(VENDOR_PERMISSIONS) as VendorPermissionKey[];
const VENDOR = buildVendor();

function buildApp(deps: PurchaseDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/vendors", createVendorRouter(deps));
  return app;
}

describe("Vendor routes (Ch.54, ADR-017)", () => {
  it("POST /api/v1/vendors creates a Prospect Vendor (201) without internal IDs", async () => {
    const deps = createPurchaseDeps([VENDOR_PERMISSIONS.create]);
    deps.repository.findVendorByName.mockResolvedValue(null);
    deps.repository.createVendor.mockResolvedValue(VENDOR);

    const res = await request(buildApp(deps))
      .post("/api/v1/vendors")
      .send({ companyUuid: VENDOR.companyUuid, name: VENDOR.name, paymentTerms: "Net-45" });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(VendorStatus.Prospect);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.tenantId).toBeUndefined();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/vendors").query({ companyUuid: VENDOR.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listVendorsByCompany).not.toHaveBeenCalled();
  });

  it("POST /api/v1/vendors/:vendorUuid/qualify qualifies Vendor (VEN-003)", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findVendorByUuid.mockResolvedValue(VENDOR);
    deps.repository.updateVendor.mockImplementation(async (_t, _u, props) =>
      buildVendor({ ...VENDOR, status: props.status, qualifiedAt: props.qualifiedAt }),
    );

    const res = await request(buildApp(deps)).post(`/api/v1/vendors/${VENDOR.uuid}/qualify`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(VendorStatus.Active);
  });

  it("PUT /api/v1/vendors/:vendorUuid/banking requires purchase.vendor.edit_banking (§54.18)", async () => {
    const deps = createPurchaseDeps([VENDOR_PERMISSIONS.edit]);
    const denied = await request(buildApp(deps))
      .put(`/api/v1/vendors/${VENDOR.uuid}/banking`)
      .send({ bankName: "HDFC", bankAccountName: "GS", bankAccountNumber: "123", bankRoutingCode: "HDFC0001" });
    expect(denied.status).toBe(403);

    const allowedDeps = createPurchaseDeps([VENDOR_PERMISSIONS.editBanking]);
    allowedDeps.repository.findVendorByUuid.mockResolvedValue(VENDOR);
    allowedDeps.repository.updateVendor.mockImplementation(async (_t, _u, props) =>
      buildVendor({ ...VENDOR, bankName: props.bankName, bankingVerifiedAt: props.bankingVerifiedAt }),
    );
    const allowed = await request(buildApp(allowedDeps))
      .put(`/api/v1/vendors/${VENDOR.uuid}/banking`)
      .send({ bankName: "HDFC", bankAccountName: "GS", bankAccountNumber: "123", bankRoutingCode: "HDFC0001", markVerified: true });
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.bankName).toBe("HDFC");
  });
});
