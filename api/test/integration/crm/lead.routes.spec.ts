import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createLeadRouter } from "../../../src/shared/crm";
import { CrmDependencies } from "../../../src/shared/crm/business/crm.composition";
import { LEAD_PERMISSIONS, LeadPermissionKey } from "../../../src/shared/crm/business/lead-authorization";
import { LeadSource } from "../../../src/shared/crm/domain/enums/lead-source.enum";
import { LeadStatus } from "../../../src/shared/crm/domain/enums/lead-status.enum";
import {
  ACTOR_USER_UUID,
  buildLead,
  COMPANY_UUID,
  createCrmDeps,
  LEAD_UUID,
  OPPORTUNITY_UUID,
} from "../../../src/shared/crm/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(LEAD_PERMISSIONS) as LeadPermissionKey[];

function buildApp(deps: CrmDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/leads", createLeadRouter(deps));
  return app;
}

describe("Lead routes (Ch.71, ADR-032)", () => {
  it("POST /api/v1/leads creates a Lead (201) without internal IDs", async () => {
    const deps = createCrmDeps([LEAD_PERMISSIONS.create]);
    deps.repository.createLead.mockResolvedValue(buildLead());

    const res = await request(buildApp(deps)).post("/api/v1/leads").send({
      companyUuid: COMPANY_UUID,
      fullName: "Priya Nair",
      organizationName: "Acme Manufacturing",
      email: "priya@acme.example",
      phone: "+91-9876543210",
      source: LeadSource.Website,
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(LeadStatus.New);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.tenantId).toBeUndefined();
  });

  it("lifecycle routes execute contact, qualify, disqualify, and convert", async () => {
    const deps = createCrmDeps(ALL_KEYS);
    deps.repository.updateLead.mockImplementation(async (_t, _u, props) =>
      buildLead({
        status: props.status ?? LeadStatus.New,
        disqualificationReason: props.disqualificationReason ?? null,
        convertedOpportunityUuid: props.convertedOpportunityUuid ?? null,
      }),
    );

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.New }));
    const contacted = await request(buildApp(deps)).post(`/api/v1/leads/${LEAD_UUID}/contact`);
    expect(contacted.status).toBe(200);
    expect(contacted.body.data.status).toBe(LeadStatus.Contacted);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Contacted }));
    const disqualified = await request(buildApp(deps))
      .post(`/api/v1/leads/${LEAD_UUID}/disqualify`)
      .send({ reason: "Timing mismatch" });
    expect(disqualified.status).toBe(200);
    expect(disqualified.body.data.status).toBe(LeadStatus.Disqualified);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Disqualified }));
    const qualified = await request(buildApp(deps)).post(`/api/v1/leads/${LEAD_UUID}/qualify`);
    expect(qualified.status).toBe(200);
    expect(qualified.body.data.status).toBe(LeadStatus.Qualified);

    deps.repository.findLeadByUuid.mockResolvedValue(buildLead({ status: LeadStatus.Qualified }));
    const converted = await request(buildApp(deps))
      .post(`/api/v1/leads/${LEAD_UUID}/convert`)
      .send({ opportunityUuid: OPPORTUNITY_UUID });
    expect(converted.status).toBe(200);
    expect(converted.body.data.status).toBe(LeadStatus.Converted);
    expect(converted.body.data.convertedOpportunityUuid).toBe(OPPORTUNITY_UUID);
  });

  it("exposes no DELETE route (LED-003) and fast-fails with 403 AUTHZ_PERMISSION_DENIED", async () => {
    const deps = createCrmDeps([]);
    const denied = await request(buildApp(deps)).get("/api/v1/leads").query({ companyUuid: COMPANY_UUID });
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listLeadsByCompany).not.toHaveBeenCalled();

    const del = await request(buildApp(createCrmDeps(ALL_KEYS))).delete(`/api/v1/leads/${LEAD_UUID}`);
    expect(del.status).toBe(404);
  });
});
