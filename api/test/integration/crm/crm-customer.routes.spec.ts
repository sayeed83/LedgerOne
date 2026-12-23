import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createCrmCustomerRouter } from "../../../src/shared/crm";
import { CrmDependencies } from "../../../src/shared/crm/business/crm.composition";
import {
  CRM_CUSTOMER_PERMISSIONS,
  CrmCustomerPermissionKey,
} from "../../../src/shared/crm/business/crm-customer-authorization";
import {
  ACTOR_USER_UUID,
  buildCrmCustomer,
  COMPANY_UUID,
  createCrmDeps,
  CRM_CUSTOMER_UUID,
  SALES_CUSTOMER_UUID,
  SECOND_OWNER_USER_UUID,
} from "../../../src/shared/crm/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(CRM_CUSTOMER_PERMISSIONS) as CrmCustomerPermissionKey[];

function buildApp(deps: CrmDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/crm-customers", createCrmCustomerRouter(deps));
  return app;
}

describe("CRM Customer routes (Ch.74, ADR-035)", () => {
  it("POST /api/v1/crm-customers creates a CRM Customer (201) without internal IDs", async () => {
    const deps = createCrmDeps([CRM_CUSTOMER_PERMISSIONS.create]);
    deps.repository.createCrmCustomer.mockResolvedValue(buildCrmCustomer());

    const res = await request(buildApp(deps)).post("/api/v1/crm-customers").send({
      companyUuid: COMPANY_UUID,
      displayName: "Regional Hardware Store",
      relationshipOwnerUserUuid: ACTOR_USER_UUID,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.relationshipOwnerUserUuid).toBe(ACTOR_USER_UUID);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.tenantId).toBeUndefined();
  });

  it("assign-owner and link-sales-customer endpoints enforce CRC-001 & Ch.74.13", async () => {
    const deps = createCrmDeps(ALL_KEYS);
    deps.repository.findCrmCustomerByUuid.mockResolvedValue(buildCrmCustomer());
    deps.repository.updateCrmCustomer.mockImplementation(async (_t, _u, props) =>
      buildCrmCustomer({
        relationshipOwnerUserUuid: props.relationshipOwnerUserUuid ?? ACTOR_USER_UUID,
        salesCustomerUuid:
          props.salesCustomerUuid !== undefined ? props.salesCustomerUuid : null,
      }),
    );

    const linked = await request(buildApp(deps))
      .put(`/api/v1/crm-customers/${CRM_CUSTOMER_UUID}/link-sales-customer`)
      .send({ salesCustomerUuid: SALES_CUSTOMER_UUID });
    expect(linked.status).toBe(200);
    expect(linked.body.data.salesCustomerUuid).toBe(SALES_CUSTOMER_UUID);

    const reassigned = await request(buildApp(deps))
      .post(`/api/v1/crm-customers/${CRM_CUSTOMER_UUID}/assign-owner`)
      .send({ relationshipOwnerUserUuid: SECOND_OWNER_USER_UUID });
    expect(reassigned.status).toBe(200);
    expect(reassigned.body.data.relationshipOwnerUserUuid).toBe(SECOND_OWNER_USER_UUID);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createCrmDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/crm-customers")
      .query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listCrmCustomersByCompany).not.toHaveBeenCalled();
  });
});
